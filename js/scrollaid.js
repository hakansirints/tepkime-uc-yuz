/* Telefonda kaydırma yardımı:
   B · kenar kaydırma şeridi: kayan alanın sağ kenarında ince tutamak; 3B panellerin üstünde de her zaman kaydırır.
   C · "↓" köşe düğmesi: alanın altında görünmeyen içerik varsa alt köşede yuvarlak ok; dokununca bir ekran aşağı kayar, en alta gelince kaybolur.
   Kayan alan sayfadan sayfaya değiştiği için o an ekrandaki en büyük kayan öğe kendiliğinden bulunur. */
(function (T) {
  'use strict';
  const root = document.documentElement;
  let sc = null, stickH = 0, rail, knob, more, drag = null, raf = 0, findTmr = 0;

  function make() {
    rail = document.createElement('div');
    rail.id = 'sa-rail'; rail.setAttribute('aria-hidden', 'true'); rail.hidden = true;
    knob = document.createElement('i'); rail.appendChild(knob);
    more = document.createElement('button');
    more.type = 'button'; more.id = 'sa-more'; more.textContent = '↓'; more.hidden = true;
    more.title = 'Devamı var: aşağı kaydır'; more.setAttribute('aria-label', 'Devamı var, aşağı kaydır');
    more.addEventListener('click', () => { if (sc) sc.scrollBy({ top: sc.clientHeight * 0.8, behavior: 'smooth' }); });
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
          if (el.clientHeight < (el.classList.contains('s7-left') ? 120 : minH) || !scrolls(el)) continue; // 7. aşama: kısa ekranda da ekleme şeridi aşağıda kalır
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
    // köşe düğmesi: kaydırma şeridinin alt ucunda, şeritle aynı sütunda; altında yazı/düğme varsa boş bir yere kadar yukarı kayar
    if (!more.hidden) {
      const x = r.right - 12 - 15, yb = r.bottom - stickH - 36;
      let y = yb;
      for (let k = 0; k <= 20; k++) { const yy = yb - k * 8; if (yy < r.top + 8) break; if (free(x, yy)) { y = yy; break; } }
      Object.assign(more.style, { left: x + 'px', top: y + 'px' });
    }
  }
  /** Düğmenin konacağı 30×30 alanın altında okunacak bir şey (yazı, düğme, görsel) yok mu? */
  const TAGS = /^(BUTTON|INPUT|TEXTAREA|SELECT|IMG|SVG|A|LABEL)$/;
  function free(x, y) {
    const box = { l: x - 2, t: y - 2, r: x + 32, b: y + 32 };
    const hit = (q) => q.left < box.r && q.right > box.l && q.top < box.b && q.bottom > box.t;
    const rng = document.createRange();
    for (const [dx, dy] of [[15, 15], [3, 3], [27, 3], [3, 27], [27, 27]]) {
      const el = document.elementsFromPoint(x + dx, y + dy).find((e) => e !== more && e !== rail && !rail.contains(e));
      if (!el) continue;
      if (TAGS.test(el.tagName.toUpperCase()) || el.closest('button, a, label, svg')) return false;
      // bu öğenin içindeki yazıların gerçek satır kutuları düğmenin alanına giriyor mu?
      const tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      for (let n = tw.nextNode(), c = 0; n && c < 60; n = tw.nextNode(), c++) {
        if (!n.textContent.trim()) continue;
        rng.selectNodeContents(n);
        for (const q of rng.getClientRects()) if (hit(q)) return false;
      }
      for (const b of el.querySelectorAll('button, img, svg, input')) if (b.offsetParent && hit(b.getBoundingClientRect())) return false;
    }
    return true;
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
