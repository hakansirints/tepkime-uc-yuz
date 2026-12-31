/* Çoklu panel 3B görüntüleyici: tek WebGL bağlamı, her DOM paneli kendi sahnesini çizer (scissor). */
(function (T) {
  'use strict';
  const U = T.U;

  const Viewer = { ready: false, panels: [] };

  Viewer.init = function (canvas) {
    if (Viewer.ready) { Viewer.resize(); return; }
    const r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.toneMappingExposure = 1.05;
    r.localClippingEnabled = true;
    r.setClearColor(0x000000, 0);
    Viewer.renderer = r;
    Viewer.env = T.makeEnvironment(r);
    Viewer.ready = true;
    Viewer.resize();
    window.addEventListener('resize', () => Viewer.resize());
    Viewer._loop();
  };
  // Tuvalin ekrandaki ölçüsü kullanılır (iOS döndürmede innerWidth/innerHeight geç güncellenir)
  Viewer.resize = function () {
    const el = Viewer.renderer.domElement;
    const w = el.clientWidth || window.innerWidth, h = el.clientHeight || window.innerHeight;
    Viewer._cw = w; Viewer._ch = h;
    Viewer.renderer.setSize(w, h, false);
  };

  /** Panel oluştur. opts: {onPick(obj, hit), onHover, rotate:true, fitPad, autoRotate} */
  Viewer.addPanel = function (el, opts) {
    opts = opts || {};
    const scene = new THREE.Scene();
    scene.environment = Viewer.env;
    const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(3, 5, 6); scene.add(key);
    const rim = new THREE.DirectionalLight(0x9fd3ff, 0.8); rim.position.set(-4, 2, -5); scene.add(rim);
    scene.add(new THREE.AmbientLight(0xffffff, 0.25));
    const camera = new THREE.PerspectiveCamera(opts.fov || 32, 1, opts.near || 0.05, opts.far || 500);
    camera.position.set(0, 0, 12);
    const root = new THREE.Group();
    scene.add(root);
    const p = {
      el, scene, camera, root, opts,
      yaw: opts.yaw || 0, pitch: opts.pitch || 0.12, gYaw: opts.yaw || 0, gPitch: opts.pitch || 0.12,
      dist: 12, gDist: 12, center: new THREE.Vector3(), gCenter: new THREE.Vector3(),
      updaters: [], visible: true, minDist: opts.minDist || 4
    };
    p.onUpdate = (fn) => { p.updaters.push(fn); return fn; };
    p.fit = (instant, box) => { p._fitArgs = { box: box || null, fitted: true }; Viewer.fit(p, instant, box); };
    // panel boyutu değişince (pencere, bölüm gizleme, yerleşim) kamerayı yeniden sığdır
    if (window.ResizeObserver) {
      let lastW = 0, lastH = 0;
      p._ro = new ResizeObserver((ents) => {
        const r = ents[0].contentRect;
        if (Math.abs(r.width - lastW) < 2 && Math.abs(r.height - lastH) < 2) return;
        lastW = r.width; lastH = r.height;
        if (p.opts.onResize && r.width > 60 && p.opts.onResize(r.width, r.height)) return; // yeniden dizildi (fit içeride yapıldı)
        if (p._fitArgs && r.width > 60) Viewer.fit(p, false, p._fitArgs.box);
      });
      p._ro.observe(el);
    }
    Viewer._bindPanel(p);
    Viewer.panels.push(p);
    return p;
  };

  Viewer.removePanel = function (p) {
    const i = Viewer.panels.indexOf(p);
    if (i >= 0) Viewer.panels.splice(i, 1);
    if (p._unbind) p._unbind();
    if (p._ro) { p._ro.disconnect(); p._ro = null; }
    Viewer._yaziSil(p);
    if (p._mask) { p._mask.mesh.geometry.dispose(); p._mask = null; }
  };
  Viewer.clear = function () {
    Viewer.panels.slice().forEach((p) => Viewer.removePanel(p));
    if (Viewer.renderer) { Viewer.renderer.setScissorTest(false); Viewer.renderer.clear(); }
  };

  /** İçeriğe göre kamerayı ayarla */
  Viewer.fit = function (p, instant, boxOverride) {
    const box = new THREE.Box3();
    let any = false;
    p.root.updateMatrixWorld(true);
    if (boxOverride) { box.copy(boxOverride); any = true; }
    else {
      // her üst düzey tanecik için ayrı kutu: tanecikler kendi ekseninde döner/salınır, kamera da
      // sağa-sola çevrilebilir. Bu yüzden yatayda (xz) dönmeden bağımsız bir daire payı ayrılır.
      const spin = p.opts.fitSpin != null ? p.opts.fitSpin : p.opts.labelRoom !== 0;
      p.root.children.forEach((top) => {
        const gb = new THREE.Box3();
        let has = false;
        top.traverse((o) => {
          // soluk (ghost) kristal komşuları da görünür: kadraja dahil edilir
          if (o.isMesh && !o.userData.noFit && o.visible) {
            o.geometry.computeBoundingBox();
            gb.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld)); has = true;
          }
        });
        if (!has) return;
        any = true;
        if (spin) {
          const c = gb.getCenter(new THREE.Vector3()), s = gb.getSize(new THREE.Vector3());
          const r = Math.hypot(s.x, s.z) / 2 + 0.12; // +salınım payı
          gb.min.x = c.x - r; gb.max.x = c.x + r; gb.min.z = c.z - r; gb.max.z = c.z + r;
          gb.min.y -= 0.1; gb.max.y += 0.1;
        }
        box.union(gb);
      });
    }
    if (!any) { p.gCenter.set(0, 0, 0); p.gDist = 12; return; }
    const size = box.getSize(new THREE.Vector3());
    p.gSize = size.clone();
    box.getCenter(p.gCenter);
    const rect = p.el.getBoundingClientRect();
    const aspect = Math.max(0.3, rect.width / Math.max(1, rect.height));
    const pad = p.opts.fitPad || 1.25;
    const vfov = (p.camera.fov * Math.PI) / 180;
    const hNeed = (size.y + (p.opts.labelRoom != null ? p.opts.labelRoom : 0.9)) * pad;
    const wNeed = size.x * pad;
    // panel başlığı (üstte) ve not/düğme şeridi (altta) modeli örtmesin: serbest dikey alana sığdır
    let hTop = 0, hBot = 0;
    // dikey telefon, 3. aşama: etiketlerin ekrandaki boyu sabit, kadraj onlara piksel olarak yer ayırır
    const dar = document.documentElement.classList.contains('phone-p') && p.opts.labelRoom !== 0 && !!p.el.closest('.track-a');
    if (rect.height > 0) {
      const tEl = p.el.querySelector(':scope > .ptitle');
      if (tEl && tEl.offsetParent) hTop = Math.max(0, tEl.getBoundingClientRect().bottom - rect.top - 8);
      // yatay telefonda alttaki etiket (ör. AgCl(k)) düğme satırına değmesin: biraz daha pay
      const de = document.documentElement, padB = de.classList.contains('phone-l') && !de.classList.contains('phone-p') ? -4 : 8;
      p.el.querySelectorAll(':scope > .pnote, :scope > .pbtns').forEach((b) => {
        if (b.offsetParent && (b.textContent.trim() || b.classList.contains('cap-band'))) hBot = Math.max(hBot, rect.bottom - b.getBoundingClientRect().top - padB);
      });
      // kısa dik telefon: en alttaki etiket (ör. NH₄Cl(k)) kartın altında kesilmesin
      if (p.opts.altPay && rect.height < 300 && de.classList.contains('phone-p')) hBot = Math.max(hBot, p.opts.altPay);
      if (p.el.classList.contains('big')) hBot = Math.max(hBot, 26); // büyütülmüş kartta alt etiket kenara değmesin
      const maxCut = rect.height * (dar ? 0.6 : 0.4);
      hTop = Math.min(hTop, maxCut); hBot = Math.min(hBot, maxCut);
    }
    const freeK = rect.height > 0 ? rect.height / Math.max(1, rect.height - hTop - hBot) : 1;
    if (dar) hBot += 38;
    const dH = dar ? size.y * 1.06 / 2 / Math.tan(vfov / 2) * rect.height / Math.max(50, rect.height - hTop - hBot - 8) : hNeed / 2 / Math.tan(vfov / 2) * freeK;
    const dW = wNeed / 2 / Math.tan(vfov / 2) / aspect;
    p.gDist = Math.max(p.minDist, dH, dW) + size.z * 0.5;
    p.gCenter.y -= dar || p.opts.labelRoom != null ? 0 : 0.15;
    if (hTop || hBot) p.gCenter.y += (hTop - hBot) / 2 / rect.height * 2 * p.gDist * Math.tan(vfov / 2);
    if (instant) { p.dist = p.gDist; p.center.copy(p.gCenter); }
  };

  const ray = new THREE.Raycaster();
  function pick(p, e) {
    const r = p.el.getBoundingClientRect();
    const v = new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(v, p.camera);
    const hits = ray.intersectObject(p.root, true).filter((h) => h.object.isMesh && !h.object.userData.ghost && h.object.visible && !h.object.userData.noPick);
    if (!hits.length) return null;
    for (const h of hits) {
      let o = h.object;
      while (o && o !== p.root) { if (o.userData && o.userData.pickable) return { group: o, mesh: h.object, point: h.point }; o = o.parent; }
    }
    return { group: null, mesh: hits[0].object, point: hits[0].point };
  }

  Viewer._bindPanel = function (p) {
    const el = p.el;
    let down = null, pinch = null;
    const onDown = (e) => {
      if (pinch) return;
      if (e.target !== el && !e.target.classList.contains('pempty') && e.target.closest('button,select,input,textarea')) return;
      down = { x: e.clientX, y: e.clientY, yaw: p.gYaw, pitch: p.gPitch, moved: false, id: e.pointerId };
      try { el.setPointerCapture(e.pointerId); } catch (er) { /* */ }
    };
    const onMove = (e) => {
      if (down && down.id === e.pointerId) {
        const dx = e.clientX - down.x, dy = e.clientY - down.y;
        if (Math.abs(dx) + Math.abs(dy) > 5) down.moved = true;
        // dokunmatikte yön kilidi: ilk 8 px yatay ise model yalnızca döner (yaw),
        // dikey ise hiç dönmez; sayfa kayar (touch-action: pan-y)
        if (e.pointerType === 'touch') {
          if (!down.ax && Math.abs(dx) + Math.abs(dy) > 8) down.ax = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
          if (down.ax === 'x' && p.opts.rotate !== false) p.gYaw = U.clamp(down.yaw + dx * 0.008, -1.2, 1.2);
          return;
        }
        if (down.moved && p.opts.rotate !== false) {
          p.gYaw = U.clamp(down.yaw + dx * 0.008, -1.2, 1.2);
          p.gPitch = U.clamp(down.pitch + dy * 0.006, -0.6, 0.8);
        }
        return;
      }
      if (e.pointerType !== 'mouse') return;
      const h = pick(p, e);
      el.style.cursor = h && h.group && p.opts.onPick ? 'pointer' : (p.opts.rotate !== false ? 'grab' : '');
      if (p.opts.onHover) p.opts.onHover(h);
    };
    // dokunma / tıklama: tek dokunuş = onPick; taneciğe çift dokunuş = o taneciğe yakınlaş, boş yere çift dokunuş = görünümü sıfırla.
    // Çift dokunuş ikinci dokunuşla anlaşılır; bu yüzden taneciğe tek dokunuş (ör. çıkarma) kısa bir süre (DBL ms) bekletilir.
    const DBL = 280;
    let lastTap = null, pickTimer = 0;
    const onUp = (e) => {
      if (!down || down.id !== e.pointerId) return;
      const moved = down.moved;
      down = null;
      if (moved) { Viewer._syncZoom(p); return; }
      const h = pick(p, e);
      const now = performance.now();
      if (zoomOn && lastTap && now - lastTap.t < DBL && Math.hypot(e.clientX - lastTap.x, e.clientY - lastTap.y) < 30) {
        clearTimeout(pickTimer); pickTimer = 0; lastTap = null;
        if (h && h.group) Viewer.focusOn(p, h.group); else Viewer.resetView(p);
        return;
      }
      lastTap = { t: now, x: e.clientX, y: e.clientY };
      if (!p.opts.onPick) return;
      // boş yere dokunuş hemen iletilir (gecikme yok); taneciğe dokunuş çift dokunuş olmayacağı anlaşılınca
      if (!zoomOn || !h || !h.group) { p.opts.onPick(h, e); return; }
      clearTimeout(pickTimer);
      pickTimer = setTimeout(() => { pickTimer = 0; if (Viewer.panels.includes(p)) p.opts.onPick(h, e); }, DBL);
    };
    const zoomOn = p.opts.zoom !== false;
    const onWheel = (e) => {
      if (!zoomOn) return;
      e.preventDefault();
      Viewer.zoomAt(p, (p.zoomMul || 1) * Math.exp(e.deltaY * 0.0012), e.clientX, e.clientY);
    };
    // iki parmak: sıkıştırınca parmakların ortasına yakınlaşır, birlikte sürüklenince görüntü kayar
    const touches = new Map();
    const mid = () => { const [a, b] = [...touches.values()]; return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.hypot(a.x - b.x, a.y - b.y) || 1 }; };
    const tDown = (e) => {
      if (e.pointerType !== 'touch' || !zoomOn) return;
      touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (touches.size === 2) {
        const m = mid();
        pinch = { d: m.d, z: p.zoomMul || 1, x: m.x, y: m.y };
        down = null; lastTap = null; // döndürmeyi ve çift dokunuşu bırak
      }
    };
    const tMove = (e) => {
      if (!touches.has(e.pointerId)) return;
      touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pinch && touches.size === 2) {
        const m = mid();
        Viewer.panBy(p, m.x - pinch.x, m.y - pinch.y, true);
        pinch.x = m.x; pinch.y = m.y;
        Viewer.zoomAt(p, pinch.z * pinch.d / m.d, m.x, m.y);
      }
    };
    const tUp = (e) => { touches.delete(e.pointerId); if (touches.size < 2) pinch = null; };
    // iki parmak hareketinde sayfa kaymasın (touch-action: pan-y tek parmak dikey kaydırma için açık kalır)
    const tBlock = (e) => { if (zoomOn && e.touches && e.touches.length > 1 && e.cancelable) e.preventDefault(); };
    el.addEventListener('pointerdown', tDown, true);
    el.addEventListener('pointermove', tMove, true);
    el.addEventListener('pointerup', tUp, true);
    el.addEventListener('pointercancel', tUp, true);
    el.addEventListener('pointerdown', onDown);
    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerup', onUp);
    el.addEventListener('pointercancel', onUp);
    el.addEventListener('wheel', onWheel, { passive: false });
    el.addEventListener('touchmove', tBlock, { passive: false });
    // yakınlaştırma düğmeleri yok: tekerlek / iki parmak imlecin ya da parmakların olduğu yere yakınlaştırır; çift dokunuş onUp'ta
    const onDbl = (e) => { if (zoomOn) e.preventDefault(); };
    el.style.touchAction = 'pan-y'; // dikey kaydırma sayfada kalır; yatay sürükleme döndürür; iki parmak yakınlaştırır ve kaydırır
    if (zoomOn) {
      if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
      el.addEventListener('dblclick', onDbl);
    }
    p._unbind = () => {
      clearTimeout(pickTimer);
      el.removeEventListener('touchmove', tBlock);
      el.removeEventListener('dblclick', onDbl);
      el.removeEventListener('pointerdown', tDown, true);
      el.removeEventListener('pointermove', tMove, true);
      el.removeEventListener('pointerup', tUp, true);
      el.removeEventListener('pointercancel', tUp, true);
      el.removeEventListener('pointerdown', onDown);
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerup', onUp);
      el.removeEventListener('pointercancel', onUp);
      el.removeEventListener('wheel', onWheel);
    };
  };

  /* ---------------- Yakınlaştırma ---------------- */
  Viewer.ZMIN = 0.4;  // en yakın (uzaklık × 0.4)
  Viewer.ZMAX = 1.4;  // en uzak (sabit boy etiketler daha uzakta birbirine biniyordu)
  Viewer.zoom = function (p, mul) {
    p.zoomMul = U.clamp((p.zoomMul || 1) * mul, Viewer.ZMIN, Viewer.ZMAX);
    Viewer._syncZoom(p);
  };
  Viewer._syncZoom = function () { /* yakınlaştırma düğmeleri kaldırıldı */ };
  /* Kaydırma (pan): görüş merkezinin modele göre kayması, kameranın sağ (x) ve dünya yukarı (y) ekseninde.
     Yakınlaşınca kenardaki taneciklere ulaşılır; model panelden kaçamaz (clampPan), uzaklaşınca kendiliğinden ortaya döner. */
  const panOf = (p) => p.gPan || (p.gPan = { x: 0, y: 0 });
  const tanH = (p) => Math.tan(p.camera.fov * Math.PI / 360);
  Viewer.clampPan = function (p) {
    const g = panOf(p), s = p.gSize;
    if (!s) { g.x = g.y = 0; return; }
    const r = p.el.getBoundingClientRect(), asp = r.height > 0 ? r.width / r.height : 1;
    const d = p.gDist * (p.zoomMul || 1), vh = d * tanH(p), vw = vh * asp;
    const lr = p.opts.labelRoom != null ? p.opts.labelRoom : 0.9;
    const mx = Math.max(0, Math.max(s.x, s.z) / 2 - vw * 0.7), my = Math.max(0, (s.y + lr) / 2 - vh * 0.7);
    g.x = U.clamp(g.x, -mx, mx); g.y = U.clamp(g.y, -my, my);
  };
  /** ekranda dx, dy piksel sürükleme: içerik parmakla birlikte kayar */
  Viewer.panBy = function (p, dx, dy, now) {
    const r = p.el.getBoundingClientRect(); if (!(r.height > 0)) return;
    const pw = 2 * p.dist * tanH(p) / r.height, g = panOf(p);
    g.x -= dx * pw; g.y += dy * pw;
    Viewer.clampPan(p);
    if (now && p.pan) { p.pan.x = g.x; p.pan.y = g.y; }
  };
  /** yakınlaştırmayı z yap; (cx, cy) ekran noktasının altındaki yer yerinde kalsın */
  Viewer.zoomAt = function (p, z, cx, cy) {
    const z0 = p.zoomMul || 1, z1 = U.clamp(z, Viewer.ZMIN, Viewer.ZMAX);
    p.zoomMul = z1;
    const r = p.el.getBoundingClientRect();
    if (cx != null && r.width > 0 && r.height > 0) {
      const nx = ((cx - r.left) / r.width) * 2 - 1, ny = -(((cy - r.top) / r.height) * 2 - 1);
      const vh = p.gDist * z0 * tanH(p), vw = vh * (r.width / r.height), g = panOf(p), f = 1 - z1 / z0;
      g.x += nx * vw * f; g.y += ny * vh * f;
    }
    Viewer.clampPan(p);
    Viewer._syncZoom(p);
  };
  /** bir taneciğe yakınlaş: o tanecik ortaya gelir (çift dokunuş). Aynı taneciğe yeniden çift dokunuş görünümü sıfırlar. */
  Viewer.focusOn = function (p, group) {
    if (p._focusG === group && (p.zoomMul || 1) < 0.8) { Viewer.resetView(p); return; }
    const box = new THREE.Box3().setFromObject(group), c = box.getCenter(new THREE.Vector3());
    p.zoomMul = Math.min(p.zoomMul || 1, 0.55);
    const yaw = p.gYaw || 0, rel = c.sub(p.gCenter), g = panOf(p);
    g.x = rel.x * Math.cos(yaw) - rel.z * Math.sin(yaw); g.y = rel.y;
    p._focusG = group;
    Viewer.clampPan(p);
  };
  /** Yakınlaştırma, kaydırma ve döndürmeyi başlangıca al (boş yere çift dokunuş) */
  Viewer.resetView = function (p) {
    p.zoomMul = 1; p.gYaw = p.opts.yaw || 0; p.gPitch = p.opts.pitch != null ? p.opts.pitch : 0.12;
    const g = panOf(p); g.x = g.y = 0; p._focusG = null;
  };

  /* ---------------- Yuvarlak köşeler ----------------
     Sahneler kartın içinde değil, üstteki tek tuvalde dikdörtgen olarak çizilir; kartın border-radius'u onları kırpmaz.
     Bu yüzden her panel çizildikten sonra kartın köşe yarıçapı dışında kalan dört köşe parçası şeffaf boyanır
     (renk 0, alfa 0, harmanlama yok). Ölçüler CSS pikseli; tuvalde kartın kenar çizgisi (border) de açıkta kalır. */
  const maskMat = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0, blending: THREE.NoBlending, depthTest: false, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
  const maskCam = new THREE.OrthographicCamera(0, 1, 1, 0, -1, 1);
  const maskScene = new THREE.Scene();
  const cornerGeo = (w, h, b, rad) => {
    // rad: [üst-sol, üst-sağ, alt-sağ, alt-sol] iç yarıçaplar; b: [sol, üst, sağ, alt] kenar kalınlıkları
    const pos = [], N = 10;
    const fan = (cx, cy, ox, oy, rr, a0) => {
      if (rr <= 0.5) return;
      for (let i = 0; i < N; i++) {
        const t0 = a0 + (i / N) * Math.PI / 2, t1 = a0 + ((i + 1) / N) * Math.PI / 2;
        pos.push(cx, cy, 0, ox + rr * Math.cos(t0), oy + rr * Math.sin(t0), 0, ox + rr * Math.cos(t1), oy + rr * Math.sin(t1), 0);
      }
    };
    const L = b[0], Tp = b[1], R = w - b[2], B = b[3], Y = h - Tp;
    // kenar çizgisi şeridi: sahne kartın çerçevesinin üstüne taşmasın
    const strip = (x0, y0, x1, y1) => { if (x1 - x0 > 0 && y1 - y0 > 0) pos.push(x0, y0, 0, x1, y0, 0, x1, y1, 0, x0, y0, 0, x1, y1, 0, x0, y1, 0); };
    strip(0, 0, w, B); strip(0, Y, w, h); strip(0, B, L, Y); strip(R, B, w, Y);
    fan(L, Y, L + rad[0], Y - rad[0], rad[0], Math.PI / 2);         // üst-sol: köşe (L,Y), yay 90°→180°
    fan(R, Y, R - rad[1], Y - rad[1], rad[1], 0);                   // üst-sağ: yay 0°→90°
    fan(R, B, R - rad[2], B + rad[2], rad[2], -Math.PI / 2);        // alt-sağ: yay 270°→360°
    fan(L, B, L + rad[3], B + rad[3], rad[3], Math.PI);             // alt-sol: yay 180°→270°
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    return g;
  };
  Viewer._maskPanel = function (p, rect, y) {
    const r = Viewer.renderer;
    // köşe yarıçapı ve kenar kalınlığı arada bir okunur (sınıf değişince güncellenir)
    if (!p._mcs || (p._mcsN = (p._mcsN || 0) + 1) > 30) {
      const cs = getComputedStyle(p.el), f = (v) => parseFloat(v) || 0;
      const b = [f(cs.borderLeftWidth), f(cs.borderTopWidth), f(cs.borderRightWidth), f(cs.borderBottomWidth)];
      const o = [cs.borderTopLeftRadius, cs.borderTopRightRadius, cs.borderBottomRightRadius, cs.borderBottomLeftRadius].map(f);
      const rad = [Math.max(0, o[0] - Math.max(b[0], b[1])), Math.max(0, o[1] - Math.max(b[2], b[1])), Math.max(0, o[2] - Math.max(b[2], b[3])), Math.max(0, o[3] - Math.max(b[0], b[3]))];
      p._mcs = { b, rad, key: b.join() + '|' + rad.join() }; p._mcsN = 0;
    }
    const w = Math.round(rect.width), hh = Math.round(rect.height);
    const key = w + 'x' + hh + '|' + p._mcs.key;
    if (!p._mask || p._mask.key !== key) {
      if (p._mask) p._mask.mesh.geometry.dispose();
      p._mask = { key, mesh: new THREE.Mesh(cornerGeo(rect.width, rect.height, p._mcs.b, p._mcs.rad), maskMat) };
      p._mask.mesh.frustumCulled = false;
    }
    if (!p._mask.mesh.geometry.attributes.position.count) return;
    maskCam.left = 0; maskCam.right = rect.width; maskCam.bottom = 0; maskCam.top = rect.height;
    maskCam.updateProjectionMatrix();
    maskScene.add(p._mask.mesh);
    const ac = r.autoClear; r.autoClear = false;
    r.render(maskScene, maskCam);
    r.autoClear = ac;
    maskScene.remove(p._mask.mesh);
  };

  /* ---------------- Yazılar ve düğmeler açık kalsın ----------------
     Tuval kartların üstünde durur; yakınlaşınca tanecikler başlığa ve düğmelere binerdi.
     Düğme şeridi: tanecikler şeridin üst kenarında kesilir. Başlık ve notlar: zeminsiz kalır, tanecikler arkalarından geçer
     (yakınlaşma sürerken yazının kopyası tuvalin üstünde gösterilir; dokunma her zaman asıl karta gider). */
  let ust = null;
  const kopya = (a, d, pse) => {
    const s = getComputedStyle(a, pse || null);
    for (const o of s) d.style.setProperty(o, s.getPropertyValue(o));
    d.style.animation = d.style.transition = 'none'; d.style.pointerEvents = 'none';
    // yazının çevresindeki ince hat #ust-yazi'dan gelir; renkli rozet ve düğmelerde yok
    d.style.textShadow = !pse && a.matches('button, .n, .s6-tapl') ? 'none' : 'inherit';
    if (pse) return;
    ['class', 'id', 'title', 'aria-label', 'tabindex'].forEach((k) => d.removeAttribute(k));
    const kids = [...d.children];
    [...a.children].forEach((x, i) => kopya(x, kids[i]));
    ['::before', '::after'].forEach((q) => {
      const c = getComputedStyle(a, q).content;
      if (!c || c === 'none' || c === 'normal') return;
      const e = document.createElement('span');
      if (c[0] === '"') { try { e.textContent = JSON.parse(c); } catch (er) { /* */ } }
      kopya(a, e, q); if (q === '::before') d.prepend(e); else d.append(e);
    });
  };
  Viewer._yaziSil = function (p) { if (p._yz) { p._yz.forEach((o) => o.d.remove()); p._yz = null; } };
  Viewer._yazilar = function (p, on, time, cTop, cBot) {
    if (!on) { Viewer._yaziSil(p); return; }
    if (!ust) { ust = document.createElement('div'); ust.id = 'ust-yazi'; ust.setAttribute('aria-hidden', 'true'); document.body.appendChild(ust); }
    if (!p._yz) p._yz = [];
    if (!p._yzAt || time - p._yzAt > 0.15 || !p._yz.length) {
      p._yzAt = time;
      const col = p.el.closest('.rep-col, .s7-card');
      const src = [...p.el.querySelectorAll(':scope > .ptitle, :scope > .pnote:not(.cap-band), :scope > .kart-buyut'), ...(col ? col.querySelectorAll(':scope > .rep-h, :scope > h4, :scope > .kart-buyut') : [])]
        .filter((e) => e.offsetParent && e.textContent.trim() + (e.tagName === 'BUTTON' ? 'x' : ''));
      p._yz = p._yz.filter((o) => { if (src.includes(o.s)) return true; o.d.remove(); return false; });
      const de = document.documentElement;
      src.forEach((s) => {
        let o = p._yz.find((x) => x.s === s);
        const key = s.outerHTML + s.offsetWidth + 'x' + s.offsetHeight + de.className + (de.dataset.theme || '') + (s.contains(document.activeElement) ? 'f' : '');
        if (o && o.key === key && (o.son || time - o.t < 0.6)) return;
        // yazı değişince hemen, geçiş canlandırması bitince bir kez daha kopyalanır
        const son = !!o && o.key === key, d = s.cloneNode(true);
        kopya(s, d);
        if (o) o.d.replaceWith(d); else { o = { s }; p._yz.push(o); ust.appendChild(d); }
        o.d = d; o.key = key; o.son = son; if (!son) o.t = time;
        Object.assign(d.style, { position: 'fixed', right: 'auto', bottom: 'auto', margin: '0', transform: 'none' });
      });
    }
    p._yz.forEach((o) => {
      const q = o.s.getBoundingClientRect(), a = Math.max(0, cTop - q.top), b = Math.max(0, q.bottom - cBot);
      o.d.style.left = q.left + 'px'; o.d.style.top = q.top + 'px';
      o.d.style.clipPath = a || b ? `inset(${a}px -4px ${b}px -4px)` : 'none';
    });
  };

  /* Telefon: kartı büyüt. Yatayda (ve o.tam ile dikeyde) kart ekranın tamamını kaplar, çubuklar altta kalır;
     dikey 5 ve 6. aşamada üst çubuk görünür kalır. Görev büyütmeden de bitirilebilir.
     o: { dikey, yatay: düğme hangi yönde görünsün (varsayılan ikisi), tam: dikeyde de tam ekran, degis(on, tam) } */
  const BUY = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">';
  const buyIco = (on) => BUY + (on ? '<path d="M6 6l12 12M18 6L6 18"/>' : '<path d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7"/>') + '</svg>';
  const dikMi = () => document.documentElement.classList.contains('phone-p');
  let olcu = null, atalar = [], yon = false;
  const tamYer = (col) => {
    // çentik ve dinamik ada payı CSS'teki güvenli alan değişkenlerinden gelir
    if (!olcu) { olcu = document.createElement('div'); olcu.id = 'tam-olcu'; document.body.appendChild(olcu); }
    const o = olcu.getBoundingClientRect();
    Object.assign(col.style, { left: o.left + 'px', top: o.top + 'px', width: o.width + 'px', height: o.height + 'px' });
    const r = col.getBoundingClientRect(); // cam efektli kapsayıcı "fixed"i kaydırabilir
    if (Math.abs(r.left - o.left) > 1) col.style.left = (2 * o.left - r.left) + 'px';
    if (Math.abs(r.top - o.top) > 1) col.style.top = (2 * o.top - r.top) + 'px';
  };
  const buyYer = (col) => {
    if (document.body.classList.contains('tam-ekran')) { tamYer(col); return; }
    const alt = (s) => { const e = document.querySelector(s); return e && e.offsetParent !== null || e && getComputedStyle(e).position === 'fixed' ? e.getBoundingClientRect().bottom : 0; };
    const W = document.querySelector('#workspace > *'), w = W ? W.getBoundingClientRect() : { left: 0, top: 0, right: window.innerWidth, bottom: window.innerHeight };
    const L = w.left + 6, tp = Math.max(alt('#topbar'), alt('#ws-task'), w.top) + 6;
    Object.assign(col.style, { left: L + 'px', top: tp + 'px', width: (w.right - 6 - L) + 'px', height: Math.max(160, Math.min(w.bottom, window.innerHeight) - 6 - tp) + 'px' });
    const r = col.getBoundingClientRect(); // cam efektli kapsayıcı "fixed"i kaydırabilir
    if (Math.abs(r.left - L) > 1) col.style.left = (2 * L - r.left) + 'px';
    if (Math.abs(r.top - tp) > 1) col.style.top = (2 * tp - r.top) + 'px';
  };
  const buySet = (col, on) => {
    if (on && Viewer.tek && Viewer.tek !== col) buySet(Viewer.tek, false);
    const b = col.querySelector(':scope > .kart-buyut'), o = col._buy, tam = on && (!dikMi() || !!o.tam);
    if (on) {
      yon = dikMi();
      // kapsayıcılar kartı kırpmasın; kaydırma yeri kapanınca geri gelsin
      if (tam) for (let a = col.parentElement; a && a !== document.body; a = a.parentElement) { atalar.push([a, a.scrollTop, a.scrollLeft]); a.classList.add('tam-ata'); }
    }
    col.classList.toggle('kart-acik', on); document.body.classList.toggle('kart-buyuk', on); document.body.classList.toggle('tam-ekran', tam);
    Viewer.tek = on ? col : null;
    b.innerHTML = buyIco(on); b.title = on ? 'Küçült' : 'Kartı büyüt'; b.setAttribute('aria-label', b.title);
    if (on) buyYer(col);
    else {
      ['left', 'top', 'width', 'height'].forEach((k) => { col.style[k] = ''; });
      atalar.forEach(([a]) => a.classList.remove('tam-ata'));
      atalar.forEach(([a, y, x]) => { a.scrollTop = y; a.scrollLeft = x; });
      atalar = [];
    }
    if (o.degis && col.isConnected) o.degis(on, tam);
  };
  Viewer.buyut = function (col, o) {
    o = col._buy = Object.assign({ dikey: true, yatay: true }, o);
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'kart-buyut' + (o.dikey ? ' dk' : '') + (o.yatay ? ' yt' : ''); b.innerHTML = buyIco(false); b.title = 'Kartı büyüt'; b.setAttribute('aria-label', b.title);
    b.addEventListener('click', (e) => { e.stopPropagation(); buySet(col, Viewer.tek !== col); });
    col.appendChild(b);
  };
  /** Büyütülmüş kart varsa eski yerine döndür */
  Viewer.kucult = function () { if (Viewer.tek) buySet(Viewer.tek, false); };
  window.addEventListener('resize', () => { const c = Viewer.tek; if (!c) return; if (!c.isConnected || dikMi() !== yon || !document.documentElement.classList.contains('phone-l')) buySet(c, false); else buyYer(c); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && Viewer.tek) { e.stopPropagation(); buySet(Viewer.tek, false); } }, true);

  Viewer._loop = function () {
    const clock = new THREE.Clock();
    const r = Viewer.renderer;
    let time = 0;
    const loop = () => {
      requestAnimationFrame(loop);
      const dt = Math.min(0.05, clock.getDelta());
      time += dt;
      if (Viewer.tek && !Viewer.tek.getClientRects().length) Viewer.kucult(); // aşama ya da sekme değişti
      if (!Viewer.panels.length) {
        // son panel kaldırıldıysa tuvaldeki eski kareyi sil (aksi hâlde atomlar ekranda asılı kalır)
        T.Iki.olc('tanecik', true);
        if (Viewer._drawn) { r.setScissorTest(false); r.clear(); Viewer._drawn = false; }
        return;
      }
      if (r.domElement.style.display === 'none') { Viewer.panels.forEach(Viewer._yaziSil); return; }
      Viewer._drawn = true;
      T.Iki.olc('tanecik');
      const cv = r.domElement;
      if (cv.clientWidth && (cv.clientWidth !== Viewer._cw || cv.clientHeight !== Viewer._ch)) Viewer.resize();
      const H = Viewer._ch;
      r.setScissorTest(false);
      r.clear();
      r.setScissorTest(true);
      for (const p of Viewer.panels) {
        const rect = p.el.getBoundingClientRect();
        if (rect.width < 4 || rect.height < 4 || rect.bottom < 0 || rect.top > H || p.el.classList.contains('collapsed') || (Viewer.tek && !Viewer.tek.contains(p.el))) { Viewer._yaziSil(p); continue; }
        // klip: kartın görünür alanı
        const k = 1 - Math.exp(-dt * 6);
        if (p.opts.autoRotate && !p._dragging) p.gYaw += 0;
        p.yaw += (p.gYaw - p.yaw) * k;
        p.pitch += (p.gPitch - p.pitch) * k;
        p.dist += (p.gDist * (p.zoomMul || 1) - p.dist) * k;
        // odak noktası varsa (ör. çökelek için beherin dibi) yakınlaştıkça merkez oraya kayar
        let tc = p.gCenter;
        if (p.zoomFocus && (p.zoomMul || 1) < 1) {
          const zt = U.clamp((1 - p.zoomMul) / (1 - Viewer.ZMIN), 0, 1);
          tc = (p._fc || (p._fc = new THREE.Vector3())).copy(p.gCenter).lerp(p.zoomFocus, Math.sqrt(zt));
        }
        // kaydırma: hedef her karede sınırlanır (uzaklaşınca ya da model değişince ortaya döner)
        if (p.gPan) {
          Viewer.clampPan(p);
          const pn = p.pan || (p.pan = { x: 0, y: 0 });
          pn.x += (p.gPan.x - pn.x) * k; pn.y += (p.gPan.y - pn.y) * k;
          if (pn.x || pn.y) {
            const tp = (p._tp || (p._tp = new THREE.Vector3())).copy(tc);
            tp.x += pn.x * Math.cos(p.yaw); tp.z -= pn.x * Math.sin(p.yaw); tp.y += pn.y;
            tc = tp;
          }
        }
        p.center.lerp(tc, k);
        p.updaters.forEach((fn) => fn(dt, time));
        const cp = Math.cos(p.pitch);
        p.camera.position.set(
          p.center.x + p.dist * Math.sin(p.yaw) * cp,
          p.center.y + p.dist * Math.sin(p.pitch),
          p.center.z + p.dist * Math.cos(p.yaw) * cp);
        p.camera.lookAt(p.center);
        Viewer._letters(p, time, rect);
        p.camera.aspect = rect.width / rect.height;
        p.camera.updateProjectionMatrix();
        const y = H - rect.bottom;
        r.setViewport(rect.left, y, rect.width, rect.height);
        // kayan bölümlerin içindeyse (telefonda alt alta dizilen kartlar) yalnızca görünen kısmı çiz:
        // tuval kartların üstünde durur, kırpılmazsa model başlıkların, sekmelerin ve alt şeridin üzerine taşar
        if (!p._clipAt || time - p._clipAt > 0.5) {
          p._clipAt = time; p._clips = [];
          for (let a = p.el.parentElement; a && a !== document.body; a = a.parentElement) {
            const o = getComputedStyle(a).overflowY;
            if (o === 'auto' || o === 'scroll' || o === 'hidden') p._clips.push(a);
          }
        }
        let cTop = rect.top, cBot = rect.bottom;
        for (const a of Viewer.tek ? [] : p._clips) {
          if (a.scrollHeight <= a.clientHeight + 1) continue;
          const c = a.getBoundingClientRect();
          cTop = Math.max(cTop, c.top); cBot = Math.min(cBot, c.bottom);
        }
        const yakin = p.dist < p.gDist * 0.97 && (p.zoomMul || 1) < 1.01;
        if (p._yk !== yakin) { p._yk = yakin; p.el.classList.toggle('yakin', yakin); }
        // dikey telefonda sırası gelmemiş kart ince şerittir: içine tanecik çizilmez
        const kilit = p.el.classList.contains('trk-lock') && document.documentElement.classList.contains('phone-p');
        if (cBot - cTop < 2 || kilit) { Viewer._yaziSil(p); continue; }
        Viewer._yazilar(p, yakin, time, cTop, cBot);
        if (!p._srAt || time - p._srAt > 0.2) {
          p._srAt = time; p._sr = 0;
          p.el.querySelectorAll(':scope > .pbtns, :scope > .cap-band').forEach((b) => { if (b.offsetParent) p._sr = Math.max(p._sr, rect.bottom - b.getBoundingClientRect().top); });
        }
        cBot = Math.min(cBot, rect.bottom - p._sr);
        if (cBot - cTop < 2) continue;
        r.setScissor(rect.left, H - cBot, rect.width, cBot - cTop);
        r.render(p.scene, p.camera);
        Viewer._maskPanel(p, rect, y);
      }
    };
    loop();
  };

  /* ---------------- Atom harfleri ----------------
     Renk tek başına yetmesin: her atomun kameraya bakan yüzeyine element simgesi (C, O, Na…) yazılır.
     Harf öndeki atomların arkasında kalır (derinlik sınaması açık). Ayarlar'daki "Atom harfleri" ile kapatılabilir. */
  const LKEY = 'tuy-atom-harf';
  Viewer.letters = (function () { try { return localStorage.getItem(LKEY) !== '0'; } catch (e) { return true; } })();
  Viewer.setLetters = function (on) { Viewer.letters = !!on; try { localStorage.setItem(LKEY, on ? '1' : '0'); } catch (e) { /* */ } };
  // harf atom merkezinden kameraya doğru 1,6 yarıçap önde: bağlı komşu atomun (ör. NO₃⁻'te N, kristalde soluk komşular)
  // yüzeyi harfin bir yanını örtmesin ("O" harfi "C" gibi görünmesin). Daha arkadaki atomun harfi yine öndekinin arkasında kalır.
  Viewer.LET_OUT = 1.6;
  const letterTex = {};
  function letterMap(sym) {
    if (letterTex[sym]) return letterTex[sym];
    const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
    x.font = `800 ${sym.length > 1 ? 70 : 84}px "Segoe UI", system-ui, Arial`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
    x.lineWidth = 14; x.strokeStyle = 'rgba(0,0,0,.82)'; x.strokeText(sym, 64, 68); x.fillStyle = '#fff'; x.fillText(sym, 64, 68);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    return (letterTex[sym] = t);
  }
  const _cp = new THREE.Vector3();
  // tek atomlu iyon (Na⁺, Cl⁻, H⁺…): altındaki etiket aynı harfi zaten yazıyor, atomun üstüne ikinci kez yazılmaz
  const soloIon = (o) => { let g = o.parent; while (g && !(g.userData && g.userData.sid)) g = g.parent; const S = g && T.SPECIES[g.userData.sid]; return !!(S && S.atoms.length === 1 && S.kind !== 'crystal'); };
  const LBL_PX = 13, LBL_SM = 10, LET_PX = 10, CAP = 0.47; // etiket büyük harf yüksekliği / atom harfi (CSS px); CAP: harfin rozet yüksekliğine oranı
  const _wp = new THREE.Vector3(), _ws = new THREE.Vector3();
  const pxWorld = (p, o, rect) => { // bu noktada 1 ekran pikseli kaç dünya birimi
    const cam = p.camera; if (cam.isOrthographicCamera) return (cam.top - cam.bottom) / (cam.zoom || 1) / rect.height;
    o.getWorldPosition(_wp); return 2 * _wp.distanceTo(cam.position) * Math.tan(cam.fov * Math.PI / 360) / rect.height;
  };
  Viewer._letters = function (p, time, rect) {
    // yeni eklenen atomları ve etiketleri yarım saniyede bir ara (model değişince kendiliğinden gelir)
    if (!p._lAt || time - p._lAt > 0.5) {
      p._lAt = time;
      const list = [], labels = [];
      p.root.traverse((o) => {
        if (o.isSprite && o.userData && o.userData.fix) { labels.push(o); return; }
        if (!o.isMesh || !o.userData || !o.userData.el || !T.ELEMENTS[o.userData.el]) return;
        let s = o.userData.letter;
        if (!s) {
          s = new THREE.Sprite(new THREE.SpriteMaterial({ map: letterMap(o.userData.el), transparent: true, depthWrite: false }));
          s.scale.set(1.35, 1.35, 1); s.userData.isLetter = true; s.userData.solo = soloIon(o); s.raycast = () => {}; // dokunmayı atoma bırak
          o.add(s); o.userData.letter = s;
        }
        list.push(o);
      });
      p._letters = list; p._fixLabels = labels;
    }
    const ok = rect && rect.height > 0;
    // etiketler ekranda sabit boyda: üst kenarı yerinde kalır, aşağı doğru büyür.
    // Tanecikler sıkışık dizilmişse (ör. 3. aşama, telefon) komşu etiketle çakışmayacak kadar küçülür; en çok %30.
    if (ok && p._fixLabels) {
      // yatay telefonda kısa kartta (ör. 2. aşama, 221 px) etiketler 10 px; ⤢ ile büyütülmüş kartta yine 13 px
      const de = document.documentElement;
      const small = rect.height < 260 && de.classList.contains('phone-l') && !de.classList.contains('phone-p') && !p.el.classList.contains('big');
      const H0 = (small ? LBL_SM : LBL_PX) / CAP, vis = [];
      for (const s of p._fixLabels) {
        if (!s.parent) continue;
        if (s.userData.top0 == null) s.userData.top0 = s.position.y + s.scale.y / 2;
        let on = s.material.opacity > 0.05; for (let q = s; q && on; q = q.parent) if (q.visible === false) on = false;
        if (!on) continue;
        _wp.set(s.position.x, s.userData.top0, s.position.z); s.parent.localToWorld(_wp); _wp.project(p.camera);
        vis.push({ x: (_wp.x + 1) / 2 * rect.width, y: (1 - _wp.y) / 2 * rect.height, w: H0 * s.userData.asp });
      }
      let k = 1;
      for (let i = 0; i < vis.length; i++) for (let j = i + 1; j < vis.length; j++) {
        const a = vis[i], b = vis[j], up = a.y <= b.y ? a : b, dn = up === a ? b : a;
        const kx = (Math.abs(a.x - b.x) - 3) * 2 / (a.w + b.w), ky = (dn.y - up.y - 3) / H0;
        k = Math.min(k, Math.max(kx, ky));
      }
      k = U.clamp(k, 0.7, 1);
      p._lk = p._lk == null ? k : p._lk + (k - p._lk) * 0.25;
      for (const s of p._fixLabels) {
        if (!s.parent || s.userData.top0 == null) continue;
        s.parent.getWorldScale(_ws);
        const h = H0 * p._lk * pxWorld(p, s, rect) / (_ws.y || 1);
        s.scale.set(h * s.userData.asp, h, 1);
        s.position.y = s.userData.top0 - h / 2;
      }
    }
    if (!p._letters) return;
    for (const o of p._letters) {
      const s = o.userData.letter; if (!s) continue;
      s.visible = Viewer.letters && !s.userData.solo;
      if (!s.visible) continue;
      o.worldToLocal(_cp.copy(p.camera.position)).normalize().multiplyScalar(Viewer.LET_OUT);
      s.position.copy(_cp);
      // küçük atomlarda (H) harf en az LET_PX; atomdan fazla taşmasın diye en çok 1,6 kat
      if (ok) { o.getWorldScale(_ws); s.scale.setScalar(U.clamp((LET_PX / CAP) * pxWorld(p, o, rect) / (_ws.y || 1), 1.35, 1.6)); }
      const m = o.material; s.material.opacity = m && m.transparent && m.opacity != null ? m.opacity : 1;
    }
  };

  /* ---------------- Küçük resimler (havuz kartları) ---------------- */
  const thumbCache = {};
  let thumbR = null, thumbScene = null, thumbCam = null;
  Viewer.thumb = function (sid) {
    if (thumbCache[sid]) return thumbCache[sid];
    if (!thumbR) {
      const c = document.createElement('canvas'); c.width = 192; c.height = 192;
      thumbR = new THREE.WebGLRenderer({ canvas: c, antialias: true, alpha: true, preserveDrawingBuffer: true });
      thumbR.outputColorSpace = THREE.SRGBColorSpace;
      thumbR.toneMapping = THREE.ACESFilmicToneMapping;
      thumbR.setClearColor(0x000000, 0);
      thumbScene = new THREE.Scene();
      thumbScene.environment = T.makeEnvironment(thumbR);
      const l = new THREE.DirectionalLight(0xffffff, 1.6); l.position.set(3, 5, 6); thumbScene.add(l);
      thumbScene.add(new THREE.AmbientLight(0xffffff, 0.3));
      thumbCam = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
    }
    const g = T.Mol.build(sid, { label: false });
    if (g.userData.lattice) g.userData.lattice.scale.setScalar(1);
    thumbScene.add(g);
    const box = new THREE.Box3().setFromObject(g);
    const size = box.getSize(new THREE.Vector3()), ctr = box.getCenter(new THREE.Vector3());
    const rad = Math.max(size.x, size.y) * 0.62 + 0.2;
    thumbCam.position.set(ctr.x + rad * 0.5, ctr.y + rad * 0.55, ctr.z + rad / Math.tan(15 * Math.PI / 180) * 0.95);
    thumbCam.lookAt(ctr);
    thumbR.render(thumbScene, thumbCam);
    const url = thumbR.domElement.toDataURL('image/png');
    thumbScene.remove(g);
    thumbCache[sid] = url;
    return url;
  };

  T.Viewer = Viewer;
})(window.TUY);
