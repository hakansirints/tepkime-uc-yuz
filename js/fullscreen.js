/* Tam ekran (adres çubuğu olmadan):
   - ⚙ Ayarlar menüsünde "⛶ Tam ekran · Açık/Kapalı" (#btn-fs). Tarayıcı tam ekranı destekliyorsa her cihazda
     (masaüstü, Android, iPad, tahta) ve her yönde görünür; kendiliğinden açılmaz, ekran yönü kilitlenmez.
   - iPhone: Safari sitelerin tam ekrana geçmesine izin vermez; satır gizli kalır.
   - Ana ekrana eklenmiş uygulamada (standalone) zaten tam ekran: html.pwa konur, satır gizli. */
(function () {
  'use strict';
  const d = document, html = d.documentElement;
  const standalone = (window.matchMedia && matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches) || navigator.standalone === true;
  const req = html.requestFullscreen || html.webkitRequestFullscreen;
  const canFs = !!req && !!(d.fullscreenEnabled || d.webkitFullscreenEnabled);
  const fsEl = () => d.fullscreenElement || d.webkitFullscreenElement;
  if (standalone) html.classList.add('pwa');
  if (standalone || !canFs) return;

  const enter = () => { try { const p = req.call(html, { navigationUI: 'hide' }); if (p && p.catch) p.catch(() => {}); } catch (e) { /* */ } };
  const exit = () => { const f = d.exitFullscreen || d.webkitExitFullscreen; if (f && fsEl()) f.call(d); };

  const setup = () => {
    const btn = d.getElementById('btn-fs');
    if (!btn) return;
    btn.hidden = false;
    const sync = () => {
      const on = !!fsEl();
      btn.setAttribute('aria-checked', on ? 'true' : 'false');
      btn.classList.toggle('on', on);
      const v = btn.querySelector('.sm-val'); if (v) v.textContent = on ? 'Açık' : 'Kapalı';
      html.classList.toggle('is-fs', on);
    };
    btn.addEventListener('click', () => { if (fsEl()) exit(); else enter(); });
    d.addEventListener('fullscreenchange', sync);
    d.addEventListener('webkitfullscreenchange', sync);
    sync();
  };
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', setup); else setup();
})();
