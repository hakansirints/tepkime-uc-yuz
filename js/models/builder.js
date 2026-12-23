/* Model kurucu: tanecik havuzu + "Tepkime öncesi / Etkileşirken / Tepkime sonrası" 3B bölgeleri
   + canlı atom sayacı + kademeli destek (ipucu) düzeyleri. Aşama 2, 4, 6 ve 7'de kullanılır. */
(function (T) {
  'use strict';
  const U = T.U, h = U.h, Mol = T.Mol, V = () => T.Viewer;

  const REG = {
    before: { n: 1, title: 'Tepkime öncesi', note: 'Başlangıçta kaplarda bulunan tanecikler.' },
    mid: { n: 2, title: 'Tanecikler etkileşirken', note: 'Bağlar değişebilir, atomlar yeniden düzenlenir.' },
    after: { n: 3, title: 'Tepkime sonrası', note: 'Oluşan tanecikler ve ortamda kalanlar.' }
  };
  // yatay telefon kart büyütme düğmesi simgeleri (metin değil: sekme adlarına karışmasın)
  const SVG = (d) => '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + d + '"/></svg>';
  const BIG_ICO = SVG('M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7');
  const SMALL_ICO = SVG('M6 6l12 12M18 6L6 18');

  class Builder {
    /**
     * opts: {reaction, pool:[sid], model:{before,after}, lockBefore, showCounter, hints:true,
     *        onChange(model), rightTop(el), modelNote() → korunum kutusunun altındaki sınama durumu}
     */
    constructor(container, opts) {
      this.o = opts;
      this.model = opts.model;
      this.target = opts.lockBefore ? 'after' : (opts.startTarget || 'before');
      // twoCard: "Etkileşirken" kartı yok; Önce → Sonra arasında ok, canlandırma Önce kartında oynar (Aşama 2)
      this.two = !!opts.twoCard;
      this.hintLevel = { before: 0, after: 0 };
      this.panels = {};
      this.groups = { before: [], after: [] };
      this._build(container);
      this.refresh();
    }
    _build(container) {
      const o = this.o;
      const pool = h('div.pool',
        null,
        h('h3', { text: 'Tanecik havuzu' }),
        this.poolHintEl = h('div.pool-hint', { html: 'Bir karta <b>tıkla</b>: seçili bölüme eklenir. Ya da kartı bölüme <b>sürükle</b>.' }),
        this.switchEl = o.lockBefore ? null : h('div.target-switch', null,
          h('button.btn.sm.ghost', { 'data-t': 'before', title: 'Tıkladığın kartlar “Tepkime öncesi” bölümüne eklenir' }, h('span.sn.r-before', { text: '1' }), 'Öncesi'),
          h('button.btn.sm.ghost', { 'data-t': 'after', title: 'Tıkladığın kartlar “Tepkime sonrası” bölümüne eklenir' }, h('span.sn.r-after', { text: this.two ? '2' : '3' }), 'Sonrası')),
        this.gridEl = h('div.pool-grid', { style: { marginTop: '8px' } }));
      if (this.switchEl) this.switchEl.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => this.setTarget(b.dataset.t)));

      // havuz kartları
      o.pool.forEach((sid) => {
        const sp = T.SPECIES[sid];
        const card = h('div.pcard', { draggable: 'true', title: sp.name + ' — eklemek için tıkla', 'data-sid': sid },
          h('img', { alt: '', src: V().thumb(sid) }),
          h('div.f', { text: T.speciesLabel(sid) }),
          h('div.nm', { text: sp.card || sp.name }));
        card.addEventListener('click', () => this.add(this.target, sid));
        card.addEventListener('dragstart', (e) => { e.dataTransfer.setData('text/plain', sid); e.dataTransfer.effectAllowed = 'copy'; });
        this.gridEl.appendChild(card);
      });

      // bölgeler
      const mk = (key, aq) => {
        const r = REG[key];
        const focusBtn = h('button.pbtn', { title: 'Bu bölümü büyüt (diğerlerini gizle)', 'aria-label': 'Büyüt', text: 'Büyüt' });
        const hideBtn = h('button.pbtn', { title: 'Bu bölümü gizle', 'aria-label': 'Gizle', text: 'Gizle' });
        focusBtn.addEventListener('click', (e) => { e.stopPropagation(); this.focusRegion(key); });
        hideBtn.addEventListener('click', (e) => { e.stopPropagation(); this.toggleRegion(key, false); });
        const strip = h('button.pstrip', { title: r.title + ' — göster' }, h('span.n', { text: String(r.n) }), h('span.vt', { text: r.title }));
        strip.addEventListener('click', (e) => { e.stopPropagation(); this.toggleRegion(key, true); });
        // kısa yönlendirme sorusu (yalnızca yatay telefonda görünür)
        const q = key === 'before' ? (o.lockBefore ? null : 'Karıştırmadan önce kaplarda hangi tanecikler vardı?')
          : key === 'mid' ? 'Bağlar değişebilir, atomlar yeniden düzenlenir. ▶ Canlandır ile izle.'
            : 'Tepkime bitince kapta hangi tanecikler var?';
        const num = String(this.two && key === 'after' ? 2 : r.n);
        strip.querySelector('.n').textContent = num;
        // yatay telefon (iki kart): evre yazısı başlıkta (.pcap), ⤢ kartı büyütür (yalnızca CSS ile o düzende görünür)
        let bigBtn = null, pcap = null;
        if (this.two) {
          bigBtn = h('button.pbig', { type: 'button', title: 'Kartı büyüt', 'aria-label': 'Kartı büyüt', html: BIG_ICO });
          bigBtn.addEventListener('click', (e) => { e.stopPropagation(); this.toggleBig(key); });
          if (key === 'before') pcap = h('span.pcap');
        }
        const el = h('div.mpanel' + (aq ? '.aq' : ''), { 'data-region': key },
          h('div.ptitle', null, h('span.n', { text: num }), h('span.ptxt', { text: r.title }), pcap, h('span.pctl', null, focusBtn, hideBtn), bigBtn, q ? h('div.m-q', { text: q }) : null),
          h('div.pempty', { text: '' }),
          strip);
        return el;
      };
      this.regEl = this.two ? { before: mk('before', true), after: mk('after', true) } : { before: mk('before', true), mid: mk('mid', false), after: mk('after', true) };
      this.open = this.two ? { before: true, after: true } : { before: true, mid: true, after: true };
      ['before', 'after'].forEach((k) => {
        const el = this.regEl[k];
        el.addEventListener('dragover', (e) => { if (k === 'before' && this.o.lockBefore) return; e.preventDefault(); el.classList.add('drop-on'); });
        el.addEventListener('dragleave', () => el.classList.remove('drop-on'));
        el.addEventListener('drop', (e) => { e.preventDefault(); el.classList.remove('drop-on'); const sid = e.dataTransfer.getData('text/plain'); if (sid && T.SPECIES[sid]) this.add(k, sid); });
        el.addEventListener('click', (e) => { if (e.target === el || e.target.classList.contains('pempty')) { if (!(k === 'before' && this.o.lockBefore)) this.setTarget(k); } });
      });
      this.playBtn = h('button.btn.sm.primary', { text: '▶ Canlandır' });
      if (this.two) {
        // Önce kartında: kaydırıcı + Canlandır (iki bölüm de dolunca görünür), üstünde kısa alt yazı
        this.playBtn.addEventListener('click', () => this.playTwo());
        this.slider = h('input', { type: 'range', min: 0, max: 1000, value: 0, style: { width: '140px' }, 'aria-label': 'Zaman' });
        this.slider.addEventListener('input', () => this._seekTwo(this.slider.value / 1000));
        this.backBtn = h('button.btn.sm.ghost', { title: 'Kartı tepkime öncesi hâline döndür', 'aria-label': 'Başa dön' }, '↺', h('span.bl', { text: ' Başa dön' }));
        this.backBtn.hidden = true;
        this.backBtn.addEventListener('click', () => { if (this.rearr && this.rearr.t > 0) { this.rearr.pause(); this.rewinding = true; } });
        this.pbtns = h('div.pbtns', null, this.slider, this.backBtn, this.playBtn);
        this.cap = h('div.pnote.trk-cap.cap-band'); // telefonda 3B alanın altında kendi şeridi (CSS); kamera bu şeridi boş alan saymaz
        this.regEl.before.append(this.pbtns, this.cap);
        this.arrow = U.trkArrow();
        this.regionsEl = h('div.three-regions.two-regions', null, this.regEl.before, this.arrow, this.regEl.after);
      } else {
        this.playBtn.addEventListener('click', () => this.playMid());
        this.regEl.mid.appendChild(h('div.pbtns', null, this.playBtn));
        this.regionsEl = h('div.three-regions', null, this.regEl.before, this.regEl.mid, this.regEl.after);
      }
      const center = h('div.build-center', null, this.regionsEl);

      // sağ kart
      this.counterEl = h('div');
      this.hintEl = h('div.hint-box');
      this.rightSlot = h('div');
      // korunma kuralları sayaç satırlarının altında küçük bir dipnot
      const rules = h('div.cnt-rule', { text: 'Atom türleri, her türün toplam atom sayısı ve toplam yük korunur.' });
      const right = h('div.side-card', null,
        o.showCounter === false
          ? h('div', null, h('h3', { html: '⚖️ Korunma kontrolü' }), rules)
          : h('div.counter-box', null, h('h3.sr-only', { text: '🔢 Atom sayacı' }), this.counterEl, rules),
        o.hints === false ? null : this.hintEl,
        this.rightSlot);
      this.rightEl = right;
      this.el = h('div.grid-build', null, pool, center, right);
      container.appendChild(this.el);

      // 3B paneller
      ['before', 'after'].forEach((k) => {
        this.panels[k] = V().addPanel(this.regEl[k], {
          fitPad: 1.18,
          // panel en-boy oranı belirgin değişince tanecikleri yeniden diz
          onResize: (w, hh) => {
            const a = U.clamp(w / hh, 0.45, 2.2), old = this._asp && this._asp[k];
            if (old && Math.abs(Math.log(a / old)) < 0.25) return false;
            if (!this.groups[k].length) { if (this._asp) this._asp[k] = a; return false; }
            this._renderRegion(k);
            return true;
          },
          onPick: (hit) => {
            if (!hit || !hit.group) return;
            if (k === 'before' && this.o.lockBefore) { U.toast('Bu bölüm bu görevde hazır verildi.'); return; }
            this.remove(k, hit.group.userData.sid);
          },
          onHover: (hit) => this._hover(k, hit)
        });
        this.panels[k].onUpdate((dt, t) => this._bob(k, t));
      });
      if (this.two) this.panels.before.onUpdate((dt) => this._tickTwo(dt));
      else {
        this.panels.mid = V().addPanel(this.regEl.mid, { fitPad: 1.1 });
        this.panels.mid.onUpdate((dt) => { if (this.rearr) this.rearr.update(dt); });
      }
      this.setTarget(this.target);
      if (o.hints !== false) this._renderHints();
    }
    /** Bölüm göster/gizle: gizlenen bölüm ince bir şeride dönüşür, kalanlar alanı paylaşır */
    toggleRegion(key, on) {
      if (!on && Object.keys(this.open).filter((k) => this.open[k]).length <= 1) { U.toast('En az bir bölüm açık kalmalı.'); return; }
      this.open[key] = on;
      this._applyLayout();
    }
    /** Yalnızca bu bölümü göster; zaten tek açıksa hepsini geri aç */
    focusRegion(key) {
      const only = Object.keys(this.open).every((k) => this.open[k] === (k === key));
      Object.keys(this.open).forEach((k) => { this.open[k] = only ? true : k === key; });
      this._applyLayout();
    }
    _applyLayout() {
      const fr = this.two ? 'minmax(0,1fr)' : '1fr';
      const w = { before: fr, mid: '0.8fr', after: fr };
      const keys = Object.keys(this.open);
      const cols = keys.map((k) => (this.open[k] ? w[k] : '42px'));
      if (this.two) cols.splice(1, 0, '84px'); // ok sütunu
      this.regionsEl.style.gridTemplateColumns = cols.join(' ');
      keys.forEach((k) => {
        this.regEl[k].classList.toggle('collapsed', !this.open[k]);
        const only = Object.keys(this.open).every((x) => this.open[x] === (x === k));
        const fb = this.regEl[k].querySelector('.pbtn');
        fb.textContent = only ? 'Tümünü göster' : 'Büyüt';
        fb.setAttribute('aria-label', fb.textContent);
        fb.title = only ? 'Tüm bölümleri göster' : 'Bu bölümü büyüt (diğerlerini gizle)';
      });
      // kameralar, panel boyutu değişince görüntüleyici tarafından yeniden sığdırılır
    }
    setTarget(t) {
      if (this.o.lockBefore && t === 'before') return;
      this.target = t;
      ['before', 'after'].forEach((k) => this.regEl[k].classList.toggle('target', k === t));
      if (this.switchEl) this.switchEl.querySelectorAll('button').forEach((b) => { b.classList.toggle('on', b.dataset.t === t); b.setAttribute('aria-pressed', String(b.dataset.t === t)); });
      // seçim yalnızca görünüşle değil, yazıyla da belli olsun
      if (this.poolHintEl && this.switchEl) this.poolHintEl.innerHTML = 'Bir karta <b>tıkla</b>: <b>' + (t === 'before' ? '1 · Tepkime öncesi' : (this.two ? '2' : '3') + ' · Tepkime sonrası') + '</b> bölümüne eklenir. Ya da kartı bölüme <b>sürükle</b>.';
      if (this.o.hints !== false) this._renderHints();
      this._renderCounts();
    }
    /** Havuz kartlarında seçili bölümdeki adet (×1, ×2…; rozet yatay telefonda görünür) */
    _renderCounts() {
      const ms = this.model[this.target] || {};
      this.gridEl.querySelectorAll('.pcard').forEach((c) => {
        const n = ms[c.dataset.sid];
        if (n) c.dataset.cnt = n; else delete c.dataset.cnt;
      });
    }
    add(region, sid) {
      if (region === 'before' && this.o.lockBefore) return;
      const ms = this.model[region];
      const total = Object.values(ms).reduce((a, b) => a + b, 0);
      if (total >= 10) { U.toast('Bir bölüme en fazla 10 tanecik koyabilirsin.'); return; }
      ms[sid] = (ms[sid] || 0) + 1;
      T.Audio.click();
      this._changed(region);
    }
    remove(region, sid) {
      const ms = this.model[region];
      if (!ms[sid]) return;
      ms[sid]--;
      if (!ms[sid]) delete ms[sid];
      T.Audio.click();
      U.toast(T.speciesLabel(sid) + ' havuza geri alındı.', 1400);
      this._changed(region);
    }
    _changed(region) {
      this._renderRegion(region);
      this._renderChips();
      this._renderCounter();
      this._renderCounts();
      this._resetMid();
      if (this.o.onChange) this.o.onChange(this.model);
    }
    refresh() {
      this._renderRegion('before');
      this._renderRegion('after');
      this._renderChips();
      this._renderCounter();
      this._renderCounts();
      this._resetMid();
    }
    _renderRegion(k) {
      const p = this.panels[k];
      this.groups[k].forEach((g) => p.root.remove(g));
      this.groups[k] = [];
      const ids = [];
      Object.keys(this.model[k]).forEach((sid) => { for (let i = 0; i < this.model[k][sid]; i++) ids.push(sid); });
      const gs = ids.map((sid) => { const g = Mol.build(sid, { labelH: 0.55 }); g.userData.pickable = true; return g; });
      // dizilim panelin en-boy oranına uysun: dar-uzun panelde tanecikler alt alta gelir, küçülmez
      const rr = this.regEl[k].getBoundingClientRect();
      const asp = rr.width > 60 && rr.height > 60 ? U.clamp(rr.width / rr.height, 0.45, 2.2) : 1;
      this._asp = this._asp || {};
      this._asp[k] = asp;
      // dikey telefonda uzun panel: daha az sütun, daha büyük tanecik (6 tanecik 3×2 yerine 2×3)
      const lay = document.documentElement.classList.contains('phone-p') && asp < 1 ? Math.max(0.4, asp * 0.75) : asp;
      const pos = k === 'after' ? this._zoneLayout(gs, lay) : Mol.layout(gs, { gap: 0.7, aspect: lay, jitter: true });
      if (k === 'after') {
        if (this._zone) p.root.remove(this._zone);
        this._zone = pos.zone || null;
        if (this._zone) p.root.add(this._zone);
      }
      // canlandırma Önce kartında oynuyorsa (iki kart düzeni) yeni tanecikler gizli kalır
      const hide = this.two && k === 'before' && this.rearr && this.rearr.group.visible;
      gs.forEach((g, i) => { g.position.copy(pos[i]); g.userData.home = pos[i].clone(); g.userData.ph = Math.random() * 6.28; if (hide) g.visible = false; p.root.add(g); });
      this.groups[k] = gs;
      if (hide) p.fit(true, this.rearr.fitBoth()); else p.fit();
      const empty = this.regEl[k].querySelector('.pempty');
      empty.textContent = ids.length ? '' : (k === 'before' ? 'Boş. Havuzdan tepkime öncesindeki tanecikleri ekle.' : 'Boş. Havuzdan tepkime sonrasındaki tanecikleri ekle.');
    }
    /** Tepkime sonrası: gazlar üstte (kabın üstüne çıkar), sulu çözelti altta; aralarında kesikli çizgi */
    _zoneLayout(gs, lay) {
      const isGas = (g) => !!T.SPECIES[g.userData.sid].gas;
      const gas = gs.filter(isGas), aq = gs.filter((g) => !isGas(g));
      if (!gas.length || !aq.length) return Mol.layout(gs, { gap: 0.7, aspect: lay, jitter: true });
      // iki bölge alt alta: her bölge tek sıra (en çok 3 sütun) kalsın ki tanecikler küçülmesin
      const lg = Mol.layout(gas, { gap: 0.7, cols: Math.min(gas.length, 3), jitter: true });
      const la = Mol.layout(aq, { gap: 0.7, cols: Math.min(aq.length, 3), jitter: true });
      const rad = (arr) => Math.max(...arr.map((g) => g.userData.radius));
      const rg = rad(gas), ra = rad(aq), LBL = 0.85, GAP = 0.9;
      const gMin = Math.min(...lg.map((v) => v.y)), aMax = Math.max(...la.map((v) => v.y));
      const dyG = GAP - (gMin - rg - LBL), dyA = -GAP - (aMax + ra);
      lg.forEach((v) => { v.y += dyG; }); la.forEach((v) => { v.y += dyA; });
      const all = lg.concat(la), list = gas.concat(aq);
      const x0 = Math.min(...all.map((v, i) => v.x - list[i].userData.radius)), x1 = Math.max(...all.map((v, i) => v.x + list[i].userData.radius));
      const z = new THREE.Group();
      z.userData.isZone = true;
      const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(x0 - 0.3, 0, 0), new THREE.Vector3(x1 + 0.3, 0, 0)]),
        new THREE.LineDashedMaterial({ color: 0x2f6f9f, dashSize: 0.16, gapSize: 0.12, transparent: true, opacity: 0.85, depthTest: false }));
      line.computeLineDistances(); line.renderOrder = 40; z.add(line);
      const tag = (text, y) => {
        const s = Mol.label(text, { h: 0.56, bg: 'rgba(255,255,255,0.92)', color: '#164e7a' });
        s.center.set(0, 0.5); s.position.set(x0 - 0.3, y, 0.6); z.add(s);
      };
      tag('↑ Gaz (g) · kabın üstüne çıkar', 0.38);
      tag('Sulu çözelti', -0.38);
      // asıl tanecik dizisi ile aynı sırada konumlar
      const out = gs.map((g) => (isGas(g) ? lg[gas.indexOf(g)] : la[aq.indexOf(g)]));
      out.zone = z;
      return out;
    }
    _bob(k, t) {
      this.groups[k].forEach((g) => {
        const ph = g.userData.ph;
        const amp = T.SPECIES[g.userData.sid].kind === 'crystal' ? 0.02 : 0.09;
        g.position.set(g.userData.home.x + Math.sin(t * 0.9 + ph) * amp, g.userData.home.y + Math.sin(t * 1.3 + ph * 2) * amp, g.userData.home.z + Math.cos(t * 0.7 + ph) * amp);
        if (T.SPECIES[g.userData.sid].kind !== 'crystal') g.rotation.y = Math.sin(t * 0.4 + ph) * 0.5;
      });
    }
    _hover(k, hit) {
      const sid = hit && hit.group ? hit.group.userData.sid : null;
      this.groups[k].forEach((g) => {
        const on = hit && hit.group === g;
        if (!!g.userData._hov !== on) { g.userData._hov = on; g.scale.setScalar(on ? 1.08 : 1); }
      });
      this.regEl[k].title = sid ? T.speciesLabel(sid) + ' — geri almak için tıkla' : '';
    }
    /* Bölümlerin altındaki tanecik çipleri kaldırıldı; tanecikler 3B görünümde eklenip (havuz) çıkarılır (dokunma). */
    _renderChips() {}
    _renderCounter() {
      if (this.o.showCounter === false) return;
      const cb = T.countAtoms(this.model.before), ca = T.countAtoms(this.model.after);
      const els = T.EL_ORDER.filter((e) => cb[e] || ca[e]);
      if (!els.length) { this.counterEl.innerHTML = '<p class="muted small" style="margin:0">Tanecik ekledikçe atomlar burada sayılır.</p>'; return; }
      // counterIdle: öğrenci henüz bir şey eklemediyse kırmızı uyarı yerine gri, nötr durum
      const idle = !!(this.o.counterIdle && this.o.counterIdle(this.model));
      const showSt = this.o.counterStatus !== false && !idle;
      const mis = [];
      const rows = els.map((e) => {
        const b = cb[e] || 0, a = ca[e] || 0, ok = b === a;
        if (!ok) mis.push(`${e} ${b}≠${a}`);
        return `<div class="cnt-r${showSt && !ok ? ' mis' : ''}"><span class="dot" style="background:${U.hex(T.ELEMENTS[e].color)}"></span><span><b>${e}</b> <span class="muted">${T.ELEMENTS[e].name}</span></span><span class="n">${b}</span><span class="ar">→</span><span class="n">${a}</span><span class="st">${showSt ? (ok ? '✓' : '≠') : ''}</span></div>`;
      }).join('');
      // toplam elektriksel yük: atomlardan ayrı bir korunum satırı
      const qb = T.totalCharge(this.model.before), qa = T.totalCharge(this.model.after), qOk = qb === qa;
      if (!qOk) mis.push(`yük ${T.fmtCharge(qb)}≠${T.fmtCharge(qa)}`);
      const qRow = `<div class="cnt-r chg${showSt && !qOk ? ' mis' : ''}"><span class="pm" aria-hidden="true">±</span><span><b class="ty"><i>Toplam </i>yük</b></span><span class="n">${T.fmtCharge(qb)}</span><span class="ar">→</span><span class="n">${T.fmtCharge(qa)}</span><span class="st">${showSt ? (qOk ? '✓' : '≠') : ''}</span></div>`;
      const status = idle ? '<div class="cnt-status idle">Henüz tanecik eklemedin</div>' : !showSt ? '' : (mis.length
        ? `<div class="cnt-status bad">⚠️ Eşit değil: ${mis.join(', ')}</div>`
        : '<div class="cnt-status">⚖️ Atomlar ve yük korunuyor</div>' + (this.o.modelNote ? this.o.modelNote() : ''));
      this.counterEl.innerHTML = status + `<div class="cnt-rows"><div class="cnt-hd"><span></span><span>Atom</span><span>Önce</span><span></span><span>Sonra</span><span></span></div>${rows}${qRow}</div>`;
    }
    _renderHints() {
      const r = this.o.reaction;
      if (!r) { this.hintEl.innerHTML = ''; return; }
      const side = this.target;
      const lv = this.hintLevel[side];
      const ref = side === 'before' ? r.before : r.after;
      const texts = [
        side === 'before'
          ? `Kaplarda <b>${r.fixed.name.toLocaleLowerCase('tr-TR')}</b> ve <b>${r.added.name.toLocaleLowerCase('tr-TR')}</b> vardı. ${r.before.HCl
            ? 'Bu deneyde maddeler gaz hâlinde karşılaşır; gazlar <b>molekülleriyle</b> gösterilir.'
            : 'Çözünen tuzlar, kuvvetli asitler ve kuvvetli bazlar suda <b>iyonlarına ayrılır</b>.' + (r.before.H2O2 ? ' Hidrojen peroksit ise <b>molekül</b> olarak çözünür.' : '') + ' Bu deneylerdeki iyonik katıları (çökelek) <b>düzenli iyon örgüsüyle</b> temsil ediyoruz.'}`
          : r.afterHint,
        'Bu bölümde bulunması gereken tanecikler: ' + Object.keys(ref).map((s) => '<b>' + T.SPECIES[s].name.toLocaleLowerCase('tr-TR') + '</b>').join(', ') + '.',
        'Formül ipucu: ' + Object.keys(ref).map((s) => `<b>${T.speciesLabel(s)}</b> ×${ref[s]}`).join(', ')
      ];
      const names = ['Yönlendirme', 'Tanecik ipucu', 'Formül ipucu'];
      // tek düğme + 3 nokta: düğme sıradaki ipucunu açar; açılmış noktalara dokununca o ipucu gösterilir.
      this.hintOpen = this.hintOpen || { before: -1, after: -1 };
      const open = this.hintOpen[side];
      const unlock = (i) => {
        this.hintLevel[side] = Math.max(this.hintLevel[side], i + 1);
        T.State.data.hintsUsed[side] = Math.max(T.State.data.hintsUsed[side] || 0, i + 1);
        T.State.save();
      };
      this.hintEl.innerHTML = '';
      const dots = h('span.hint-dots');
      names.forEach((nm, i) => {
        const d = h('button.hint-dot' + (i < lv ? '.on' : '') + (i === open ? '.cur' : ''), {
          type: 'button', title: (i + 1) + ' · ' + nm, 'aria-label': (i + 1) + '. ipucu: ' + nm,
          disabled: i < lv ? null : true, 'aria-pressed': String(i === open) });
        d.addEventListener('click', () => { this.hintOpen[side] = this.hintOpen[side] === i ? -1 : i; this._renderHints(); this._showHint(); });
        dots.appendChild(d);
      });
      const done = lv >= names.length;
      // yatay telefonda " ipucu" sözcüğü gizlenir: düğme başlık satırına sığar
      const btn = h('button.btn.sm' + (done ? '.ghost' : ''), { disabled: done ? true : null },
        ...(lv === 0 ? ['İpucu al'] : done ? ['İpuçları bitti'] : ['Sonraki', h('span.hint-long', { text: ' ipucu' }), ` (${lv + 1}/3)`]));
      btn.addEventListener('click', () => { unlock(lv); this.hintOpen[side] = lv; this._renderHints(); this._showHint(); });
      this.hintEl.appendChild(h('div.hint-head', null,
        h('span.hint-lbl', { html: '💡 İpucu <span class="muted">· ' + (side === 'before' ? 'öncesi' : 'sonrası') + '</span>' }),
        dots, btn));
      if (open >= 0 && open < lv) {
        this.hintEl.appendChild(h('div.feedback.info.hint-txt', null,
          h('div.hint-k', { text: (open + 1) + ' · ' + names[open] }), h('div', { html: texts[open] })));
      }
    }
    /** Açılan ipucu metni kaydırılan kutunun dışında kalmasın: yalnızca o kutu kaydırılır (sayfa yerinden oynamaz) */
    _showHint() {
      const t = this.hintEl.querySelector('.hint-txt');
      if (!t) return;
      requestAnimationFrame(() => {
        for (let a = t.parentElement; a && a !== document.body; a = a.parentElement) {
          const o = getComputedStyle(a).overflowY;
          if ((o === 'auto' || o === 'scroll') && a.scrollHeight > a.clientHeight + 1) {
            const ar = a.getBoundingClientRect(), tr = t.getBoundingClientRect(), hr = this.hintEl.getBoundingClientRect();
            let dy = 0;
            if (tr.bottom > ar.bottom - 6) dy = tr.bottom - ar.bottom + 6;
            // sığıyorsa ipucu başlığı (düğme) da görünür kalsın; sığmıyorsa metnin başı görünür kalsın
            const top = hr.bottom - hr.top <= ar.bottom - ar.top - 10 ? hr.top : tr.top;
            if (top - dy < ar.top + 4) dy = top - ar.top - 4;
            if (dy) a.scrollBy({ top: dy, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
            return;
          }
        }
      });
    }
    _resetMid() {
      if (this.two) return this._resetTwo();
      if (this.rearr) { this.rearr.dispose(); this.rearr = null; }
      const tb = Object.keys(this.model.before).length, ta = Object.keys(this.model.after).length;
      const empty = this.regEl.mid.querySelector('.pempty');
      this.playBtn.disabled = !(tb && ta);
      empty.textContent = tb && ta ? 'Modelin hazır. ▶ Canlandır ile atomların yeniden düzenlenmesini izle.' : 'Her iki bölüme de tanecik ekleyince burada atomların yeniden düzenlenmesini izleyebilirsin.';
    }
    /* ---- İki kart düzeni: canlandırma Önce kartında oynar; bitince son durumda kalır,
            başa dönüşü öğrenci "↺ Başa dön" ile seçer (model değişirse kendiliğinden döner) ---- */
    get ready() { return !!(Object.keys(this.model.before).length && Object.keys(this.model.after).length); }
    _resetTwo() {
      clearTimeout(this._flashTmr); this.rewinding = false;
      this.regEl.after.classList.remove('flash-ok');
      if (this.rearr) { this.rearr.dispose(); this.rearr = null; this.panels.before.fit(true); }
      this.groups.before.forEach((g) => { g.visible = true; });
      this.played = false;
      const ok = this.ready;
      this.pbtns.hidden = !ok;
      this.slider.value = 0;
      this.playBtn.disabled = false;
      this.playBtn.textContent = '▶ Canlandır';
      this.playBtn.removeAttribute('aria-label');
      this.playBtn.classList.toggle('pulse', ok);
      if (ok) this.arrow.set('ready', '▶ hazır'); else this.arrow.set('wait', 'model eksik');
      this._phaseTwo();
    }
    /** Önce kartının başlığı canlandırmanın evresini söyler; alt yazı ve "Başa dön" de buna uyar */
    _phaseTwo() {
      const R = this.rearr;
      const ph = !R || !R.group.visible || R.t <= 0 ? 'before' : (R.t >= 0.98 && !R.playing && !this.rewinding ? 'done' : 'mid');
      if (ph === this._ph) return;
      this._ph = ph;
      const P = this.regEl.before;
      P.classList.toggle('ph-mid', ph === 'mid');
      P.classList.toggle('ph-done', ph === 'done');
      P.querySelector('.ptitle .ptxt').textContent = ph === 'before' ? REG.before.title : ph === 'mid' ? 'Tanecikler etkileşirken' : 'Etkileşim tamamlandı';
      P.querySelector('.ptitle .n').textContent = ph === 'before' ? '1' : ph === 'mid' ? '⟳' : '✓';
      this.backBtn.hidden = ph === 'before';
      // önce ile sonranın atomları eşit değilse "✓ düzenlendi" denmez
      const odd = ph === 'done' && !!(R.map.lostB.length || R.map.newA.length);
      if (ph === 'before') this.cap.textContent = '';
      else if (ph === 'mid') this.cap.textContent = this.rewinding ? 'Başa dönülüyor…' : 'Tanecikler etkileşiyor, atomlar yeni düzenine geçiyor…';
      else if (odd) this.cap.textContent = 'Kırmızı halka: modelde eksik ya da fazla gösterilen atom.';
      else this.cap.innerHTML = '<span class="ev">✓ Atomlar yeniden düzenlendi. Sonuç, <b>Tepkime sonrası</b> modelinle aynı.</span>';
      // yatay telefonda alt yazı şeridi yerine başlıkta kısa hâli
      const pc = P.querySelector('.ptitle .pcap');
      if (pc) { pc.textContent = ph === 'before' ? '' : ph === 'mid' ? (this.rewinding ? '· başa dönülüyor…' : '· atomlar yer değiştiriyor…') : odd ? '· halkalı atom eksik ya da fazla' : '· sonrası modelinle aynı'; pc.classList.toggle('ok', !odd && ph === 'done'); }
    }
    /** Yatay telefon: kartı üst çubuk ile alt şerit arasındaki tüm alana büyüt / geri al */
    toggleBig(key, on) {
      const el = this.regEl[key];
      if (!el) return;
      if (on == null) on = !el.classList.contains('big');
      ['before', 'after'].forEach((k) => {
        const e = this.regEl[k]; if (!e) return;
        e.classList.remove('big'); e.style.position = e.style.left = e.style.top = e.style.width = e.style.height = '';
        const b = e.querySelector('.ptitle .pbig');
        if (b) { b.innerHTML = BIG_ICO; b.title = 'Kartı büyüt'; b.setAttribute('aria-label', 'Kartı büyüt'); b.classList.remove('on'); }
      });
      this.el.classList.toggle('has-big', on);
      if (!this._bigRs) { this._bigRs = () => { const b = this.el.querySelector('.mpanel.big'); if (b) this._placeBig(b); }; window.addEventListener('resize', this._bigRs); }
      if (!on) return;
      el.classList.add('big');
      const b = el.querySelector('.ptitle .pbig');
      if (b) { b.innerHTML = SMALL_ICO; b.title = 'Küçült'; b.setAttribute('aria-label', 'Küçült'); b.classList.add('on'); }
      this._placeBig(el);
    }
    _placeBig(el) {
      // üst çubuğun altı ile alt şeridin üstü arası; kapsayıcıdaki cam efekti "fixed"i kaydırabilir, ölçüp düzelt
      const tb = document.getElementById('topbar'), ft = document.querySelector('.ws-footer');
      const W = window.innerWidth, H = window.innerHeight;
      // yan kenarlar üst çubukla hizalı: üst çubuk zaten çentik / dinamik ada güvenli alanını hesaba katıyor
      const tr = tb ? tb.getBoundingClientRect() : null;
      const top = (tr ? tr.bottom : 0) + 6;
      const fr = ft && ft.offsetParent ? ft.getBoundingClientRect() : null;
      const bot = (fr && fr.height ? fr.top : H) - 6;
      const L = tr && tr.width ? tr.left : 8, w = tr && tr.width ? tr.width : W - 2 * L;
      Object.assign(el.style, { position: 'fixed', left: L + 'px', top: top + 'px', width: w + 'px', height: Math.max(120, bot - top) + 'px' });
      const r = el.getBoundingClientRect();
      if (Math.abs(r.left - L) > 1) el.style.left = (2 * L - r.left) + 'px';
      if (Math.abs(r.top - top) > 1) el.style.top = (2 * top - r.top) + 'px';
    }
    /** Sonuç, öğrencinin kurduğu Sonra modeliyle aynı: Sonra kartı kısa süre yeşil parlar */
    _flashAfter() {
      const A = this.regEl.after;
      A.classList.remove('flash-ok'); void A.offsetWidth; A.classList.add('flash-ok');
      clearTimeout(this._flashTmr);
      this._flashTmr = setTimeout(() => A.classList.remove('flash-ok'), 1800);
    }
    _ensureRearr() {
      if (this.rearr) return this.rearr;
      const p = this.panels.before;
      this.rearr = new T.Rearranger(p, this.model.before, this.model.after, { duration: 5.5 });
      this.rearr.group.visible = false;
      return this.rearr;
    }
    /** Önce kartında durağan tanecikler ↔ canlandırma. Kapatınca canlandırma kaldırılır
        (görüntüleyici kadrajı gizli grupları da sayar). */
    _showAnim(on) {
      if (on) {
        const R = this._ensureRearr();
        if (!R.group.visible) this.panels.before.fit(false, R.fitBoth());
        R.group.visible = true;
        this.groups.before.forEach((g) => { g.visible = false; });
      } else {
        if (this.rearr) { this.rearr.dispose(); this.rearr = null; }
        this.groups.before.forEach((g) => { g.visible = true; });
        this.panels.before.fit(false);
      }
    }
    playTwo(onDone) {
      if (!this.ready) return;
      const R = this._ensureRearr();
      this.rewinding = false;
      if (R.t >= 1) R.seek(0);
      this._showAnim(true);
      this.playBtn.classList.remove('pulse');
      this.arrow.set('run', 'oynuyor…');
      R.play(() => this._playedTwo(onDone));
      this._phaseTwo();
    }
    _playedTwo(onDone) {
      this.arrow.set('ok', '✓ düzenlendi');
      const first = !this.played;
      this.played = true;
      this.playBtn.textContent = '▶'; this.playBtn.append(h('span.bl', { text: ' Tekrar izle' }));
      this.playBtn.setAttribute('aria-label', 'Tekrar izle');
      this._phaseTwo();
      this._flashAfter();
      if (typeof onDone === 'function') onDone();
      if (first && this.o.onPlayed) this.o.onPlayed();
    }
    _seekTwo(t) {
      if (!this.ready) return;
      this.rewinding = false;
      if (t <= 0) { if (this.rearr) this._showAnim(false); this._phaseTwo(); return; }
      this._showAnim(true);
      const R = this.rearr;
      R.pause();
      R.seek(t);
      if (t >= 1) { if (this._ph !== 'done') this._playedTwo(); } else if (this.played) this.arrow.set('ok', '✓ düzenlendi');
      this._phaseTwo();
    }
    _tickTwo(dt) {
      const R = this.rearr;
      if (!R) return;
      if (this.rewinding) {
        R.seek(Math.max(0, R.t - dt * 1.6));
        this.slider.value = Math.round(R.t * 1000);
        if (R.t <= 0) { this.rewinding = false; this._showAnim(false); }
        this._phaseTwo();
        return;
      }
      R.update(dt);
      if (R.playing) this.slider.value = Math.round(R.t * 1000);
      this._phaseTwo();
    }
    playMid(onDone, track) {
      if (this.two) return this.playTwo(onDone);
      if (this.rearr) this.rearr.dispose();
      const empty = this.regEl.mid.querySelector('.pempty');
      empty.textContent = '';
      this.rearr = new T.Rearranger(this.panels.mid, this.model.before, this.model.after, { duration: 5.5 });
      this.panels.mid.fit(true, this.rearr.fitBoth());
      let info = null;
      if (track) info = this.rearr.track(track);
      this.rearr.play(onDone);
      return info;
    }
    destroy() {
      clearTimeout(this._flashTmr);
      if (this._bigRs) window.removeEventListener('resize', this._bigRs);
      if (this.rearr) { this.rearr.dispose(); this.rearr = null; }
      Object.values(this.panels).forEach((p) => V().removePanel(p));
      this.el.remove();
    }
  }

  T.Builder = Builder;
  T.REGION_META = REG;
})(window.TUY);
