/* Telefonda kaydırma yardımı:
   B · kenar kaydırma şeridi: kayan alanın sağ kenarında ince tutamak; 3B panellerin üstünde de her zaman kaydırır.
   C · "↓ Devamı var" etiketi: alanın altında görünmeyen içerik varsa kısa etiket; en alta gelince kaybolur.
   Kayan alan sayfadan sayfaya değiştiği için o an ekrandaki en büyük kayan öğe kendiliğinden bulunur. */
(function (T) {
  'use strict';
  const root = document.documentElement;
  let sc = null, stickH = 0, rail, knob, more, drag = null, raf = 0, findTmr = 0;

  function make() {
    rail = document.createElement('div');
    rail.id = 'sa-rail'; rail.setAttribute('aria-hidden', 'true'); rail.hidden = true;
    knob = document.createElement('i'); rail.appendChild(knob);
    more = document.createElement('div');
    more.id = 'sa-more'; more.textContent = '↓ Devamı var'; more.hidden = true;
    document.body.append(rail, more);
    rail.addEventListener('pointerdown', (e) => {
      if (!sc) return;
      e.preventDefault();
      const r = rail.getBoundingClientRect(), k = knob.getBoundingClientRect();
      // tutamağın dışına dokunulursa o noktaya atla
      if (e.clientY < k.top || e.clientY > k.bottom) {
        const f = (e.clientY - r.top - k.height / 2) / Math.max(1, r.height - k.height);
        sc.scrollTop = Math.max(0, Math.min(1, f)) * (sc.scrollHeight - sc.clientHeight);
      }
      drag = { y: e.clientY, st: sc.scrollTop, id: e.pointerId };
      rail.classList.add('on');
      try { rail.setPointerCapture(e.pointerId); } catch (er) { /* */ }
    });
    rail.addEventListener('pointermove', (e) => {
      if (!drag || drag.id !== e.pointerId || !sc) return;
      const r = rail.getBoundingClientRect(), kh = knob.offsetHeight, m = sc.scrollHeight - sc.clientHeight;
      sc.scrollTop = drag.st + (e.clientY - drag.y) * m / Math.max(1, r.height - kh);
    });
    const up = () => { drag = null; rail.classList.remove('on'); };
    rail.addEventListener('pointerup', up);
    rail.addEventListener('pointercancel', up);
  }

  const scrolls = (el) => {
    if (!el || !el.isConnected || el.offsetParent === null) return false;
    const oy = getComputedStyle(el).overflowY;
    return (oy === 'auto' || oy === 'scroll') && el.scrollHeight - el.clientHeight > 24;
  };
  /** O an ekrandaki en büyük kayan alan (çok küçük olanlar, örn. yan kart listeleri, sayılmaz) */
  function find() {
    findTmr = 0;
    const on = root.classList.contains('phone-l') && !document.getElementById('peek-back');
    let best = null;
    if (on) {
      const body = document.getElementById('ws-body');
      const minH = Math.max(180, innerHeight * 0.45);
      if (body) {
        const list = [body, ...body.querySelectorAll('*')];
        for (const el of list) {
          if (el.clientHeight < minH || !scrolls(el)) continue;
          if (!best || el.clientHeight > best.clientHeight) best = el;
        }
      }
    }
    sc = best;
    // alta yapışık (position: sticky; bottom) bir düğme satırı varsa etiket onun üstünde dursun
    stickH = 0;
    if (sc) for (const el of sc.querySelectorAll('*')) { if (el.offsetParent === null) continue; const cs = getComputedStyle(el); if (cs.position === 'sticky' && cs.bottom !== 'auto') stickH = Math.max(stickH, el.offsetHeight); }
    place();
  }
  const queueFind = () => { if (!findTmr) findTmr = setTimeout(find, 140); };

  function place() {
    raf = 0;
    if (!rail) return;
    const ws = document.getElementById('workspace');
    const vis = sc && sc.isConnected && ws && !ws.classList.contains('hidden') && !document.getElementById('peek-back');
    if (!vis) { rail.hidden = more.hidden = true; return; }
    const r = sc.getBoundingClientRect();
    const m = sc.scrollHeight - sc.clientHeight;
    if (m <= 24 || r.height < 80) { rail.hidden = more.hidden = true; return; }
    rail.hidden = false;
    const top = r.top + 6, h = r.height - 12;
    Object.assign(rail.style, { top: top + 'px', height: h + 'px', left: (r.right - 24) + 'px' });
    const kh = Math.max(36, Math.min(h * 0.5, h * sc.clientHeight / sc.scrollHeight));
    knob.style.height = kh + 'px';
    knob.style.transform = `translateY(${(sc.scrollTop / m) * (h - kh)}px)`;
    const left = m - sc.scrollTop;
    more.hidden = left < 16 || sc.scrollTop > 60; // öğrenci kaydırmaya başlayınca gerek kalmaz
    if (!more.hidden) Object.assign(more.style, { left: (r.left + r.width / 2) + 'px', top: (r.bottom - stickH - 34) + 'px' });
  }
  const queuePlace = () => { if (!raf) raf = requestAnimationFrame(place); };

  function init() {
    make();
    document.addEventListener('scroll', (e) => { if (e.target === sc) queuePlace(); else queueFind(); }, true);
    addEventListener('resize', queueFind);
    const ob = new MutationObserver(queueFind);
    const watch = () => {
      const b = document.getElementById('ws-body');
      if (b) ob.observe(b, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'hidden'] });
    };
    watch();
    // aşama değişimi, sekme geçişi, yükleme: arada bir yeniden bak (ucuz; yalnızca telefonda iş yapar)
    setInterval(() => { if (root.classList.contains('phone-l')) find(); else if (sc) { sc = null; place(); } }, 900);
    find();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  T.ScrollAid = { refresh: find };
})(window.TUY = window.TUY || {});
