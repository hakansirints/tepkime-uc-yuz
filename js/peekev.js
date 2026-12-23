/* Laboratuvara göz at: "Bu kapta neler oldu?" kanıt kartı.
   Göz atma görünümünde tepkime bitmiş olduğu için gaz, duman gibi kanıtlar artık görünmez.
   Kart, tepkimenin kanıtlarını (reactions.js → evidence) listeler; her satırda kanıtın oluştuğu
   anın küçük görüntüsü (öğrenci 1. aşamada deneyi yaparken sahneden yakalanır) ya da sıcaklık eğrisi bulunur.
   Satıra dokununca ilgili cisim sahnede halkayla işaretlenir.
   Küçük ekranda kapalı başlar; büyük ekranda açık gelir, birkaç saniye sonra kendiliğinden toplanır.
   Öğrencinin son tercihi (açık / kapalı) hatırlanır. */
(function (T) {
  'use strict';
  const PREF = 'tuy-kanit', SNAPS = 'tuy-anlar';
  const T0 = 22;
  let card = null, ring = null, ringOn = null, raf = 0, autoTmr = 0;

  /* ---------------- "O an" görüntüleri ---------------- */
  // tepkime başladıktan sonra kanıtın en belirgin olduğu an (sn)
  const MOMENT = { GAS: 3, PRECIP: 2.2, SMOKE: 3.2, COLOR: 6 };
  let simRef = null, taken = {};
  const loadSnaps = () => { try { return JSON.parse(sessionStorage.getItem(SNAPS)) || {}; } catch (e) { return {}; } };
  function saveSnap(rid, k, url) {
    const all = loadSnaps(); (all[rid] = all[rid] || {})[k] = url;
    try { sessionStorage.setItem(SNAPS, JSON.stringify(all)); } catch (e) { /* yer yoksa yalnızca bu oturumda kalmaz */ }
  }
  const V = () => new THREE.Vector3();
  function toScreen(p) {
    const L = T.Lab, c = L.renderer.domElement, v = p.clone().project(L.camera);
    return { x: (v.x + 1) / 2 * c.clientWidth, y: (1 - v.y) / 2 * c.clientHeight, z: v.z };
  }
  function beakerBox() {   // sabit kabın ekrandaki kutusu (CSS px)
    const L = T.Lab, F = L.fixedHome, by = T.Room.BENCH_Y, H = L.fixed.H || 0.12;
    const a = toScreen(V().set(F.x, by, F.z)), b = toScreen(V().set(F.x, by + H, F.z));
    const hgt = Math.abs(a.y - b.y);
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, h: hgt, base: a.y };
  }
  function grab(k) {
    const L = T.Lab, c = L.renderer.domElement, s = c.width / c.clientWidth;
    const bb = beakerBox();
    if (!(bb.h > 20)) return;
    const side = bb.h * 1.25, x0 = (bb.x - side / 2) * s, y0 = (bb.y - side / 2) * s;
    const out = document.createElement('canvas'); out.width = out.height = 128;
    const g = out.getContext('2d');
    try {
      g.drawImage(c, x0, y0, side * s, side * s, 0, 0, 128, 128);
      saveSnap(L.reaction.id, k, out.toDataURL('image/jpeg', 0.82));
    } catch (e) { /* tuval okunamadıysa simge kullanılır */ }
  }
  // lab.js her çizimden hemen sonra çağırır (tuval o anda hâlâ dolu)
  function afterRender() {
    const L = T.Lab, s = L.sim, r = L.reaction;
    if (!r || !s || !s.started || L.state !== 'reacting') return;
    if (s !== simRef) { simRef = s; taken = {}; }
    const o = r.obs || {};
    const want = { GAS: !!o.gas, PRECIP: !!o.precip, SMOKE: !!o.smoke, COLOR: !!o.tint };
    for (const k in MOMENT) {
      if (!want[k] || taken[k] || s.t < MOMENT[k]) continue;
      taken[k] = true; grab(k);
      break;   // bir karede tek görüntü
    }
  }

  /* ---------------- Kanıt listesi ---------------- */
  function hueName(hex) {
    const r = (hex >> 16 & 255) / 255, g = (hex >> 8 & 255) / 255, b = (hex & 255) / 255;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
    const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
    if (s < 0.25 || d < 0.12) return l > 0.8 ? 'beyaz' : 'gri';
    let hue = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    hue = (hue * 60 + 360) % 360;
    const pale = l > 0.78 ? 'açık ' : '';
    if (hue < 20 || hue >= 330) return pale + 'kırmızı';
    if (hue < 40) return pale + 'turuncu';
    if (hue < 70) return pale + 'sarı';
    if (hue < 150) return pale + 'yeşil';
    if (hue < 190) return pale + 'mavi-yeşil';
    if (hue < 255) return pale + 'mavi';
    return pale + 'mor';
  }
  const cap = (s) => s.charAt(0).toLocaleUpperCase('tr') + s.slice(1);
  const fmt = (t) => t.toFixed(1).replace('.', ',');
  function tempLog() {
    const L = T.Lab, s = L.sim;
    if (s && s.started && s.log && s.log.length > 4 && L.reaction) return s.log;
    return null;
  }
  function items(r) {
    const o = r.obs || {}, ev = r.evidence || {};
    const keys = [];
    [].concat(ev.need || [], ev.support || []).forEach((k) => String(k).split('|').forEach((x) => { if (keys.indexOf(x) < 0) keys.push(x); }));
    const log = tempLog();
    const Tf = log ? log[log.length - 1][1] : (o.temp || T0);
    const out = [];
    keys.forEach((k) => {
      if (k === 'GAS') {
        const foam = keys.indexOf('FOAM') >= 0;
        out.push({ k: 'GAS', ic: '💨', c: '#1d8fe0', t: foam ? 'Gaz ve köpük' : 'Gaz kabarcıkları',
          s: o.gas && o.gas.fromSolid ? 'Katının yüzeyinden çıktı · sonra bitti' : 'Karışınca çıktı · sonra bitti', on: 'beaker' });
      } else if (k === 'PRECIP' && o.precip) {
        out.push({ k: 'PRECIP', ic: '🧊', c: '#0f9b8e', t: cap(o.precip.name || hueName(o.precip.color)) + ' çökelek', s: 'Bulanıklaştı · dibe çöktü', on: 'bottom' });
      } else if (k === 'SMOKE') {
        out.push({ k: 'SMOKE', ic: '🌫', c: '#6b7685', t: 'Beyaz duman', s: 'Kabın ağzından yükseldi', on: 'top' });
      } else if (k === 'COLOR' && o.tint) {
        const from = hueName(r.fixed.color), to = hueName(o.tint.color);
        const txt = from === 'beyaz' || from === 'gri' ? 'Renksizden ' + to.replace(/^açık /, '') + ' renge' : cap(from) + ' renk açıldı';
        out.push({ k: 'COLOR', ic: '🎨', c: '#9b4dd6', t: 'Renk değişti', s: txt, on: 'liquid' });
      } else if (k === 'SOLID_SHRINK') {
        out.push({ k: 'SHRINK', ic: '🪨', c: '#8a6d3b', t: 'Katı küçüldü', s: 'Parçalar zamanla azaldı', on: 'bottom', snap: 'GAS' });
      } else if ((k === 'WARM' || k === 'COOL') && Math.abs(Tf - T0) >= 1) {
        const up = Tf > T0;
        out.push({ k: up ? 'WARM' : 'COOL', ic: '🌡', c: up ? '#e0651d' : '#2b6fd6', t: up ? (Tf - T0 >= 3 ? 'Isındı' : 'Biraz ısındı') : 'Sıcaklık düştü',
          s: fmt(T0) + ' → ' + fmt(Tf) + ' °C', on: 'thermo', log, Tf });
      }
    });
    return out;
  }
  function spark(it) {
    let pts = it.log ? it.log.map((p) => [p[0], p[1]]) : null;
    if (!pts) { pts = []; for (let i = 0; i <= 24; i++) { const t = i / 24 * 8; pts.push([t, T0 + (it.Tf - T0) * (1 - Math.exp(-t / 2.4))]); } }
    const t1 = pts[pts.length - 1][0] || 1;
    let lo = Infinity, hi = -Infinity; pts.forEach((p) => { lo = Math.min(lo, p[1]); hi = Math.max(hi, p[1]); });
    lo -= 0.3; hi += 0.3;
    const step = Math.max(1, Math.floor(pts.length / 40));
    const d = pts.filter((p, i) => i % step === 0 || i === pts.length - 1)
      .map((p) => (3 + p[0] / t1 * 34).toFixed(1) + ',' + (35 - (p[1] - lo) / (hi - lo) * 28).toFixed(1)).join(' ');
    return '<svg viewBox="0 0 40 40" aria-hidden="true"><polyline points="' + d + '" fill="none" stroke="' + it.c + '" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  }

  /* ---------------- Halka: dokunulan kanıtın cismi ---------------- */
  function target(on) {
    const L = T.Lab, bb = beakerBox();
    if (on === 'thermo') {
      const p = V(); L.thermo.meter.getWorldPosition(p); p.y += 0.035;
      const a = toScreen(p), b = toScreen(p.clone().add(V().set(0, 0.05, 0)));
      return { x: a.x, y: a.y, r: Math.max(22, Math.abs(a.y - b.y) * 1.15) };
    }
    if (on === 'bottom') return { x: bb.x, y: bb.base - bb.h * 0.16, r: bb.h * 0.4 };
    if (on === 'liquid') return { x: bb.x, y: bb.y + bb.h * 0.12, r: bb.h * 0.45 };
    if (on === 'top') return { x: bb.x, y: bb.y - bb.h * 0.45, r: bb.h * 0.42 };
    return { x: bb.x, y: bb.y, r: bb.h * 0.62 };
  }
  function placeRing() {
    raf = 0;
    if (!ring || !ringOn) return;
    const p = target(ringOn.on);
    Object.assign(ring.style, { left: (p.x - p.r) + 'px', top: (p.y - p.r) + 'px', width: (p.r * 2) + 'px', height: (p.r * 2) + 'px' });
    raf = requestAnimationFrame(placeRing);
  }
  function showRing(it) {
    hideRing();
    ringOn = it;
    ring = document.createElement('div'); ring.id = 'peek-ring'; ring.style.setProperty('--c', it.c);
    document.body.appendChild(ring);
    placeRing();
  }
  function hideRing() {
    if (raf) cancelAnimationFrame(raf); raf = 0;
    if (ring) ring.remove(); ring = null; ringOn = null;
    if (card) card.querySelectorAll('.pe-row.on').forEach((x) => x.classList.remove('on'));
  }

  /* ---------------- Kart ---------------- */
  const small = () => window.innerHeight < 600 || window.innerWidth < 360;
  const pref = () => { try { return localStorage.getItem(PREF); } catch (e) { return null; } };
  function setOpen(on, user) {
    if (!card) return;
    clearTimeout(autoTmr);
    card.classList.toggle('open', on);
    card.querySelector('.pe-bar').setAttribute('aria-expanded', String(on));
    if (!on) hideRing();
    if (user) { try { localStorage.setItem(PREF, on ? 'acik' : 'kapali'); } catch (e) { /* özel gezinti */ } }
  }
  function place() {
    if (!card) return;
    const tb = document.getElementById('topbar');
    const top = tb ? Math.round(tb.getBoundingClientRect().bottom) + 8 : 12;
    card.style.top = top + 'px';
    card.style.maxHeight = Math.max(120, window.innerHeight - top - 76) + 'px';
  }
  function show() {
    hide();
    const L = T.Lab, r = L.reaction;
    if (!r) return;
    const list = items(r);
    if (!list.length) return;
    const snaps = loadSnaps()[r.id] || {};
    card = document.createElement('section');
    card.id = 'peek-ev';
    card.setAttribute('aria-label', 'Bu kapta neler oldu?');
    const bar = document.createElement('button');
    bar.type = 'button'; bar.className = 'pe-bar';
    bar.innerHTML = '<b>✓ Bu kapta neler oldu?</b><span class="pe-ics" aria-hidden="true">' + list.map((x) => x.ic).join(' ') +
      '</span><span class="pe-n">' + list.length + ' gösterge</span><span class="pe-car" aria-hidden="true">▾</span>';
    bar.addEventListener('click', () => setOpen(!card.classList.contains('open'), true));
    const body = document.createElement('div'); body.className = 'pe-body';
    const inner = document.createElement('div'); inner.className = 'pe-list';
    list.forEach((it) => {
      const row = document.createElement('button');
      row.type = 'button'; row.className = 'pe-row'; row.style.setProperty('--c', it.c);
      const url = snaps[it.snap || it.k];
      const th = it.k === 'WARM' || it.k === 'COOL' ? '<span class="pe-th sp">' + spark(it) + '</span>'
        : url ? '<span class="pe-th" style="background-image:url(' + url + ')"><em>' + it.ic + '</em></span>'
        : '<span class="pe-th ic">' + it.ic + '</span>';
      row.innerHTML = th + '<span class="pe-tx"><b>' + it.t + '</b><small>' + it.s + '</small></span><span class="pe-go" aria-hidden="true">›</span>';
      row.setAttribute('aria-label', it.t + ': ' + it.s + '. Sahnede göster');
      row.addEventListener('click', () => {
        clearTimeout(autoTmr);
        const was = row.classList.contains('on');
        hideRing();
        if (!was) { row.classList.add('on'); showRing(it); }
      });
      inner.appendChild(row);
    });
    body.appendChild(inner);
    card.append(bar, body);
    document.body.appendChild(card);
    place();
    const p = pref();
    if (p) setOpen(p === 'acik');
    else if (small()) setOpen(false);
    else {
      setOpen(true);
      // öğrenci kartı görsün, sonra sahneyi kapatmasın
      autoTmr = setTimeout(() => { if (card && !card.querySelector('.pe-row.on')) setOpen(false); }, 5000);
    }
  }
  function hide() {
    clearTimeout(autoTmr);
    hideRing();
    if (card) card.remove();
    card = null;
  }
  window.addEventListener('resize', place);

  T.PeekEv = { show, hide, afterRender, items };
})(window.TUY);
