/* AŞAMA 6 — Gösterimler arasında geçiş yap: iki gösterim verilir, eksik olan üçüncüsünü öğrenci oluşturur.
   Görev 1: makro + sembolik → tanecik modeli
   Görev 2: tanecik modeli + sembolik → makroskobik gözlem
   Görev 3: makro + tanecik modeli → denklem (katsayı + hâl) */
(function (T) {
  'use strict';
  const U = T.U, h = U.h, S = T.State, V = () => T.Viewer;

  const TASKS = [
    { key: 'micro', miss: 'mic', title: 'Görev 1', sub: 'Tanecik modelini oluştur', ids: ['pbno32_ki', 'agno3_ki', 'cacl2_na2co3'] },
    { key: 'macro', miss: 'mac', title: 'Görev 2', sub: 'Gözlemi tahmin et', ids: ['cuno32_naoh', 'cacl2_na2co3', 'agno3_hcl'] },
    { key: 'sym', miss: 'sym', title: 'Görev 3', sub: 'Denklemi tamamla', ids: ['na2co3_hcl', 'caco3_hcl', 'nahco3_hcl'] }
  ];
  // öğretmenin kartındaki üç kutu: "verilen · verilen · ?"
  const REPS = [{ k: 'mac', n: 'Makroskobik', d: 'deneyde görülen' }, { k: 'mic', n: 'Tanecik', d: 'model' }, { k: 'sym', n: 'Sembolik', d: 'denklem' }];
  const NM = { mac: 'Makroskobik gözlem', mic: 'Tanecik modeli', sym: 'Sembolik gösterim' };
  const SH = { mac: 'Makroskobik', mic: 'Tanecik', sym: 'Sembolik' };
  const ORD = ['mac', 'mic', 'sym'];
  // kutuların sırası: önce verilen iki gösterim, üretilecek olan en altta
  const order = (t) => ORD.filter((k) => k !== t.miss).concat(t.miss);
  const GOAL = {
    mic: (r) => `Kaptaki gözlem ve denklem sana verildi. Kapta oluşan ${precipName(r) ? precipName(r) + ' ' : ''}katının <b>tanecik modelini</b> sen oluşturacaksın.`,
    mac: () => 'Tanecik modeli ve denklem sana verildi. Kapta ne gözleneceğini, yani <b>makroskobik gözlemi</b> sen yazacaksın.',
    sym: () => 'Kaptaki gözlem ve tanecik modeli sana verildi. <b>Sembolik gösterimi</b>, yani denklemin katsayılarını ve hâllerini sen tamamlayacaksın.'
  };
  const COLOR_WORDS = ['sarı', 'beyaz', 'mavi', 'turkuaz', 'yeşil', 'krem', 'kahve', 'turuncu', 'siyah', 'kırmızı', 'gri', 'mor', 'pembe'];
  const PRECIP_COLOR = { pbno32_ki: 'parlak sarı', agno3_hcl: 'beyaz', cuno32_naoh: 'açık mavi', cacl2_na2co3: 'beyaz', agno3_ki: 'açık sarı', cuno32_na2co3: 'mavi-yeşil' };

  // merdiven simgeleri: göz (makroskobik) · atom (tanecik) · formül (sembolik) · kilit
  const SV = (p) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
  const LICON = {
    mac: SV('<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>'),
    mic: SV('<circle cx="12" cy="12" r="2.2" fill="currentColor"/><ellipse cx="12" cy="12" rx="10" ry="4"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(120 12 12)"/>'),
    sym: SV('<path d="M4 7h6M7 4v6M4 17h6M14 12h6M17 9l3 3-3 3"/>'),
    lock: SV('<rect x="5" y="11" width="14" height="10" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>')
  };
  const precipName = (r) => r.precipName || PRECIP_COLOR[r.id];
  // yatay telefon (dikey telefonda phone-l de açık olur)
  const LAND = () => { const c = document.documentElement.classList; return c.contains('phone-l') && !c.contains('phone-p'); };
  function macroSentence(r) {
    const o = r.obs;
    if (o.type === 'precipitate') return `Karışımda ${precipName(r) || 'renkli'} bir katı (çökelek) oluşur.`; // çökme süresi yazılmaz: jelimsi çökelek bir süre askıda kalabilir
    if (o.type === 'gas') return r.fixed.solid ? 'Katı parçaların yüzeyinden gaz kabarcıkları çıkar, katı zamanla küçülür.' : 'Karışımda gaz kabarcıkları oluşur.';
    if (o.type === 'smoke') return 'Kabın ağzında beyaz bir duman oluşur, karışım ısınır.';
    return 'Karışım berrak kalır; termometre sıcaklığın arttığını gösterir.';
  }

  // verilen bir gösterimi incelerken öğrenciye neye bakacağını söyleyen soru
  function focus(t, k) {
    if (k === 'mac') return t.miss === 'mic' ? 'Kapta ne oluştu? Rengi ne, kabın neresinde toplandı?' : 'Kapta ne oluştu? Oluşan madde katı mı, gaz mı?';
    if (k === 'sym') return 'Denklemde hangi madde (k), yani katı olarak yazılmış?';
    return t.miss === 'mac' ? 'Karıştırmadan önce olmayan hangi yapı, tepkimeden sonra oluştu?' : 'Tepkimeden sonra hangi yeni tanecikler var? Her tanecikten kaç tane var?';
  }

  const Stage6 = {
    enter(body) {
      this.body = body;
      S.data.tasks6 = S.data.tasks6 || {};
      const main = S.data.reaction;
      this.rx = TASKS.map((t) => T.pickOther(t.ids, main));
      this.tabsEl = h('div.task-tabs.s6-tabs', { role: 'group', 'aria-label': 'Görevler' });
      this.area = h('div', { style: { flex: '1', minHeight: '0', display: 'flex', flexDirection: 'column', gap: '10px' } });
      body.appendChild(this.area);
      // görev düğmeleri masaüstünde aşama başlığının sağında, telefonda gövdenin başında
      this._place = () => {
        this.placeTabs(); setTimeout(() => this.placeTabs(), 150);
        // ikili/tekli eşiği geçilince verilen görünüm yeniden kurulur
        clearTimeout(this._pt);
        this._pt = setTimeout(() => { if (this.area && this.area.isConnected && this.step === 1 && this.isPair() !== this._pairNow) this.render(); }, 250);
      };
      window.addEventListener('resize', this._place);
      this.placeTabs();
      const first = TASKS.findIndex((t) => !(S.data.tasks6[t.key] && S.data.tasks6[t.key].ok));
      this.show(first < 0 ? 0 : first);
    },
    placeTabs() {
      if (!this.tabsEl) return;
      const head = U.$('#ws-head > div'), phone = !!(T.Mobile && T.Mobile.on);
      if (!phone && head) {
        head.classList.add('s6-head');
        if (this.tabsEl.parentNode !== head) head.appendChild(this.tabsEl);
      } else {
        if (head) head.classList.remove('s6-head');
        if (this.tabsEl.parentNode !== this.body) this.body.insertBefore(this.tabsEl, this.body.firstChild);
      }
    },
    renderTabs() {
      // Model A: segment denetimi — tek ray, açık görev beyaz "başparmak", biten görevde küçük ✓; yanında açık görevin işi
      this.tabsEl.innerHTML = '';
      const seg = h('div.s6-seg');
      TASKS.forEach((t, i) => {
        const done = S.data.tasks6[t.key] && S.data.tasks6[t.key].ok;
        const b = h('button.s6-sg' + (i === this.idx ? '.on' : ''), { type: 'button', title: t.sub + ' · ' + this.rx[i].name, 'aria-pressed': i === this.idx ? 'true' : 'false' },
          t.title, done ? h('span.ck', { text: '✓', 'aria-label': 'tamamlandı' }) : null);
        b.addEventListener('click', () => this.show(i));
        seg.appendChild(b);
      });
      this.tabsEl.append(seg, h('span.s6-sub', { text: TASKS[this.idx].sub }));
    },
    /* C tasarımı: öğretmenin üç kutusu solda sıralı. Verilen iki gösterim üstte, üretilecek "?" en altta.
       Öğrenci kutuları sırayla inceler; ikisini incelemeden "?" kutusu açılmaz. Her görev bir görev kartıyla başlar. */
    show(i) {
      this.idx = i; this.solo = null;
      const t = TASKS[i], r = this.rx[i];
      this.r = r;
      // başlıktaki etiket açık görevin tepkimesini gösterir (seçilen tepkimeyi değil)
      T.App.reactionChip(r, 'Bu görevin tepkimesi');
      const rec = S.data.tasks6[t.key];
      const mine = rec && rec.id === r.id, done = !!(mine && rec.ok);
      this.started = !!(mine && (rec.started || rec.ok));
      this.seen = Object.assign({}, mine && rec.seen);
      if (done) order(t).forEach((k) => { this.seen[k] = true; });
      this.open = done ? t.miss : (mine && rec.open) || this.nextOpen();
      this.renderTabs();
      this.render();
    },
    /** 0 görev kartı · 1 verilen inceleniyor · 2 "?" kutusu açık (testler ve öğretici için) */
    get step() { return !this.started ? 0 : this.open === TASKS[this.idx].miss ? 2 : 1; },
    nextOpen() { const t = TASKS[this.idx]; return order(t).find((k) => k !== t.miss && !this.seen[k]) || t.miss; },
    saveNav() {
      const t = TASKS[this.idx];
      const rec = S.data.tasks6[t.key] && S.data.tasks6[t.key].id === this.r.id ? S.data.tasks6[t.key] : { id: this.r.id, tries: 0, ok: false };
      rec.started = this.started; rec.seen = Object.assign({}, this.seen); rec.open = this.open;
      S.data.tasks6[t.key] = rec; S.save();
    },
    nav(open) { this.open = open; this.saveNav(); this.render(); },
    start() { this.started = true; this.nav(this.nextOpen()); },
    markSeen(k) { this.seen[k] = true; this.nav(this.nextOpen()); },
    /** Testte ve öğreticide doğrudan "?" kutusunu açar */
    openWork(i) { this.show(i); this.started = true; order(TASKS[i]).forEach((k) => { this.seen[k] = true; }); this.nav(TASKS[i].miss); },
    render() {
      this.cleanup();
      const A = this.area, t = TASKS[this.idx], r = this.r, done = this.isDone();
      A.innerHTML = '';
      A.className = 's6-area s6-st' + this.step + (this.step === 2 && !done ? ' s6-work' : '');
      // bu aşamada üstteki mavi görev şeridi yok: soru içeriğin hemen üstünde durur
      T.App.task(null);
      if (this._wh) { this._wh.classList.remove('work-here'); this._wh = null; }
      this.askEl = null; this.ladEl = null;
      if (!this.started) { A.appendChild(this.intro(t, r)); return; }
      this.askEl = h('div.s6-ask', { role: 'status' });
      this.ladEl = h('div.s6-lad');
      this.mainEl = h('div.s6-main');
      A.appendChild(this.askEl);
      A.appendChild(h('div.s6-k', null, this.ladEl, this.mainEl));
      this.renderLadder();
      this._pairNow = this.isPair();
      if (this.open !== t.miss) this.viewGiven(t, r, this.open);
      else if (done) this.viewMade(t, r);
      else if (t.key === 'micro') this.taskMicro(r);
      else if (t.key === 'macro') this.taskMacro(r);
      else this.taskSym(r);
      window.dispatchEvent(new Event('resize'));
    },
    /** Görev kartı: görevin amacı, sıralı üç adım ve öğretmenin üç kutusu */
    intro(t, r) {
      const g = order(t);
      const go = h('button.btn.primary.s6-go.pulse', { type: 'button', text: 'Göreve başla\u00a0→' });
      go.addEventListener('click', () => this.start());
      const hs = [`<b>${NM[g[0]]}</b> kutusunu incele`, `<b>${NM[g[1]]}</b> kutusunu incele`, `En alttaki <b>“?”</b> kutusunda ${NM[t.miss].toLocaleLowerCase('tr')} üret`];
      const tri = h('div.s6-tri3', { 'aria-hidden': 'true' });
      g.forEach((k, i) => {
        if (i) tri.appendChild(h('b', { text: '↓' }));
        tri.appendChild(h('div.s6-tb.' + k + (k === t.miss ? '.q' : ''), null, h('strong', { text: k === t.miss ? '?' : 'Verildi' }), h('span', { text: NM[k] })));
      });
      // yatay telefonda sol sütunda yer yok: uyarının sağ sütundaki eşi görünür (CSS ikisinden birini gösterir)
      const virt = () => (r.virtual ? h('p.s6-virt', { role: 'note', html: '⚠️ <b>' + (/kurşun/i.test(r.name) ? 'Kurşun bileşikleri zehirlidir; bu' : 'Bu') + ' deneyi gerçek ortamda kendin yapma.</b> Gerçek laboratuvarda ancak risk değerlendirmesi yapılarak, öğretmen gözetiminde ve atıklar ayrı toplanarak ele alınabilir.' }) : null);
      return h('div.s6-intro', null,
        h('div.s6-ib', null,
          h('span.s6-kick', { text: `Görev ${this.idx + 1} / ${TASKS.length} · ${r.name}` }), r.virtual ? h('span.r-virt', { text: 'Yalnızca sanal deney' }) : null,
          h('h3', { text: t.sub }),
          virt(),
          h('p.s6-goal', { html: GOAL[t.miss](r) }),
          h('ol.s6-hs', null, ...hs.map((x, i) => h('li', null, h('i', { text: String(i + 1) }), h('span', { html: x })))),
          go),
        h('div.s6-ir', null, tri, virt()));
    },
    isDone() { const rec = S.data.tasks6[TASKS[this.idx].key]; return !!(rec && rec.ok && rec.id === this.r.id); },
    /** Öğretmenin üç kutusu: dokununca açılır; "?" iki verilen incelenmeden kilitli */
    renderLadder() {
      if (!this.ladEl) return;
      const t = TASKS[this.idx], done = this.isDone(), g = order(t), both = this.seen[g[0]] && this.seen[g[1]];
      const E = (cls, long, short) => h('em' + cls, null, h('span.dl', { text: long }), h('span.ml', { text: short }));
      // Model E: büyük simge karoları — simge + ad (gerekirse iki satır) + durum; köşede rozet
      this.ladEl.innerHTML = '';
      const ok = (k) => (k === t.miss ? done : !!this.seen[k]);
      const pair = this.isPair();
      g.forEach((k, i) => {
        const q = k === t.miss, dis = q && !both && !done;
        const on = this.open === k || (pair && !q && this.open !== t.miss);
        let em;
        if (q) em = done ? E('.ok', '✓ Sen ürettin', '✓ Üretildi') : dis ? E('', 'İkisini inceleyince açılır', 'Kilitli') : E('.go', 'Şimdi sen üret', 'Şimdi üret');
        else em = this.seen[k] ? E('.ok', '✓ İncelendi', '✓ İncelendi') : on ? E('.go', 'İnceleniyor', 'İnceleniyor') : E('', 'Verilen · incele', 'İncele');
        const b = h('button.s6-box.' + k + (q ? '.q' : '') + (ok(k) ? '.made' : '') + (dis ? '.lock' : '') + (q && !dis && !done ? '.cur' : '') + (on ? '.on' : ''),
          { type: 'button', disabled: dis, 'aria-current': on ? 'true' : null, title: q ? 'Bu görevde senin üreteceğin gösterim' : 'Verilen gösterim' },
          h('span.bg', { text: ok(k) ? '✓' : q ? '?' : String(i + 1), 'aria-hidden': 'true' }),
          h('span.bd', { html: dis ? LICON.lock : LICON[k] }),
          h('b', null, h('span.dl', { text: NM[k] }), h('span.ml', { text: SH[k] })), em);
        b.addEventListener('click', () => {
          // ikili görünümde verilen karoya dokununca o gösterim tek başına büyür; yeniden dokununca ikiliye döner
          if (!q && this.isPair(true)) { this.solo = this.solo === k ? null : k; this.open = k; this.saveNav(); this.render(); return; }
          if (this.open !== k) { this.solo = null; this.nav(k); }
        });
        this.ladEl.appendChild(b);
      });
    },
    /** Geniş ekranda verilen iki gösterim yan yana (alan yetiyorsa). ignoreSolo: yalnızca alan ölçüsüne bak */
    isPair(ignoreSolo) {
      if (T.Mobile && T.Mobile.on) return false;
      if (!ignoreSolo && this.solo) return false;
      const t = TASKS[this.idx];
      if (!this.started || this.open === t.miss) return false;
      const m = this.mainEl;
      const w = m && m.isConnected ? m.clientWidth : 0, hh = m && m.isConnected ? m.clientHeight : 0;
      const need = t.miss === 'mac' ? 900 : 740; // tanecik + sembolik daha geniş ister
      return w >= need && hh >= 340;
    },
    /** Verilen bir gösterimin sütunu */
    givenCol(k, r) {
      if (k === 'mac') { const m = this.colMacro(r, 'after', true); return { col: m.col, mount: m.mount }; }
      // 2A (yatay telefon): verilen tanecik kartında öncesi → sonrası yan yana
      if (k === 'mic') return this.colMicro(r, LAND());
      const s = this.colSym(r);
      return { col: s.col, mount: () => {} };
    },
    /** Verilen bir kutu açık: gösterim büyük, üstte odak sorusu, altta "İnceledim" */
    viewGiven(t, r, k) {
      if (this.isPair()) return this.viewPair(t, r);
      const M = this.mainEl, g = order(t), i = g.indexOf(k), done = this.isDone();
      const c = this.givenCol(k, r);
      M.appendChild(h('div.s6-giv.one', null, c.col));
      c.mount();
      // verilen kartın etrafında mavi vurgu çerçevesi yok (kullanıcı isteği)
      this.taskBar(null, `${i + 1}. verilen · ${NM[k]}: ${focus(t, k)}`,
        k === 'mac' ? '<b>Tepkime öncesi / sonrası</b> düğmeleriyle kabın iki hâline bak. Bitince alttaki düğmeye bas.' : 'İnceleyince alttaki düğmeye bas.');
      const oth = g.find((x) => x !== k && x !== t.miss && !this.seen[x]);
      const btn = h('button.btn.primary.pulse', { type: 'button', text: oth ? `İnceledim · sıradaki: ${NM[oth]}\u00a0→` : done ? 'Ürettiğine dön\u00a0→' : 'İnceledim · “?” kutusuna geç\u00a0→' });
      btn.addEventListener('click', () => { this.solo = null; this.markSeen(k); });
      // alan yetiyorsa ikili görünüme dönüş
      const back = this.solo && this.isPair(true) ? h('button.btn.ghost', { type: 'button', text: '⇆ İkisini yan yana göster' }) : null;
      if (back) back.addEventListener('click', () => { this.solo = null; this.render(); });
      M.appendChild(h('div.s6-foot', null, h('div.s6-msg'), back, btn));
    },
    /** Verilen iki gösterim yan yana; her birinin sorusu üstte, altta tek düğme */
    viewPair(t, r) {
      const M = this.mainEl, g = order(t).filter((k) => k !== t.miss), done = this.isDone();
      const cols = g.map((k) => this.givenCol(k, r));
      M.appendChild(h('div.s6-giv.s6-pair.' + g.join('-'), null, ...cols.map((c) => c.col)));
      cols.forEach((c) => c.mount());
      this.taskBar(null, 'Verilen iki gösterimi birlikte incele',
        g.map((k) => `<b>${SH[k]}:</b> ${focus(t, k)}`).join('<br>'));
      const all = g.every((k) => this.seen[k]);
      const btn = h('button.btn.primary.pulse', { type: 'button', text: done ? 'Ürettiğine dön\u00a0→' : all ? '“?” kutusuna geç\u00a0→' : 'İkisini inceledim · “?” kutusuna geç\u00a0→' });
      btn.addEventListener('click', () => { g.forEach((k) => { this.seen[k] = true; }); this.solo = null; this.nav(t.miss); });
      M.appendChild(h('div.s6-foot', null, h('div.s6-msg', { html: g.includes('mac') ? '<b>Tepkime öncesi / sonrası</b> düğmeleriyle kabın iki hâline bak.' : '' }), btn));
    },
    /** Görev bitmişse "?" kutusunda öğrencinin ürettiği gösterim */
    viewMade(t, r) {
      const M = this.mainEl, c = this.givenCol(t.miss, r);
      c.col.classList.add('s6-made');
      c.col.querySelector('.rep-h').appendChild(h('span.s6-tapl.ok', { text: '✓ Sen ürettin' }));
      M.appendChild(h('div.s6-giv.one', null, c.col));
      c.mount();
      M.appendChild(h('div.s6-foot', null, h('div.s6-msg.ok', { html: this.note(t, r) }), this.nextBtn(false)));
      const all = this.allDone();
      this.setAsk('Üç gösterim aynı olayı anlatıyor', all ? '<b>Son aşama: Hatalı modeli geliştir</b> düğmesiyle devam et.' : 'Soldaki kutulara dokunarak üçünü yeniden inceleyebilirsin.', 'ok');
    },
    allDone() { return TASKS.every((x) => S.data.tasks6[x.key] && S.data.tasks6[x.key].ok); },
    /** Çözeltide kalan (değişmeyen) iyonların etiketleri ve oluşturacakları çözünen tuz */
    spect(r) {
      const crys = Object.keys(r.after).find((sid) => T.SPECIES[sid].kind === 'crystal');
      const sp = Object.keys(r.after).filter((sid) => T.SPECIES[sid].kind === 'ion' && r.before[sid] === r.after[sid]).map((sid) => T.speciesLabel(sid));
      const salt = crys && r.eq && r.eq.p ? r.eq.p.find((p) => p.sp && p.sp.indexOf(crys) < 0) : null;
      return { sp, salt: salt ? salt.f.replace(/\(.*\)$/, '') : '' };
    },
    /** "Pb²⁺ ve I⁻ iyonları 1:2 oranında bir iyon örgüsü oluşturdu." (önce artı iyon) */
    lattice(crys, u) {
      const n = {}; T.SPECIES[crys].comps.forEach(([sid]) => { n[sid] = (n[sid] || 0) + 1; });
      const ids = Object.keys(n).sort((a, b) => T.totalCharge({ [b]: 1 }) - T.totalCharge({ [a]: 1 }));
      return `${ids.map((s) => T.speciesLabel(s)).join(' ve ')} iyonları ${ids.map((s) => n[s]).join(':')} oranında bir iyon örgüsü oluşturdu${u > 1 ? ` (${u} formül birimi)` : ''}.`;
    },
    /** Katı molekül değildir: simge örgünün formül birimini gösterir */
    unitNote(crys) { return `Bağımsız bir ${T.speciesLabel(crys).replace(/\(k\)$/, '')} molekülü değildir; simge, örgünün <b>formül birimini</b> temsil eder.`; },
    /** Görev 2 sonucu: ne oluşur + deneyde ne gözlenir. Çökeleğin rengi gözlemdir: modeldeki atom renklerinden çıkarılamaz (off: öğrenci başka renk yazdı) */
    colorNote(r, off) {
      const pn = r.obs.type === 'precipitate' && precipName(r), k = T.eqTerms(r).find((t) => t.side === 'p' && t.s === 'k');
      return pn && k ? `${k.f} katısı oluşur; deneyde ${pn} çökelek gözlenir.<span class="s6-col">🎨 ${off ? 'Yazdığın renk gözlenenden farklı. ' : ''}Renk modelden çıkarılamaz, gözlemle öğrenilir.</span>` : '';
    },
    /** Görev 3: çözünen ürün modelde ayrı iyonlarla durur; iyon sayıları kaç formül birimi olduğunu gösterir */
    saltTerm(r) { return T.eqTerms(r).find((t) => t.side === 'p' && t.s === 'suda' && (t.sp || []).length > 1); },
    ionNote(r) {
      const t = this.saltTerm(r);
      return t ? `${t.f}(suda) için ${t.sp.map((s) => r.after[s] + ' ' + T.speciesLabel(s)).join(' ve ')}, ${['', 'bir', 'iki', 'üç', 'dört'][t.c]} formül biriminin oranını gösterir.` : '';
    },
    /** Görev 3: iki yanda eşit olmayan atomlar, öğrencinin seçtiği katsayılarla sayılır: 'Na: 2 → 1; H: 1 → 2' */
    atomDiff(terms, vals) {
      const n = {}; // element: [sol, sağ]
      terms.forEach((t, i) => {
        const f = t.f.replace(/[₀-₉]/g, (c) => '₀₁₂₃₄₅₆₇₈₉'.indexOf(c));
        for (const m of f.matchAll(/([A-Z][a-z]?)(\d*)/g)) {
          const e = n[m[1]] = n[m[1]] || [0, 0];
          e[t.side === 'r' ? 0 : 1] += (+m[2] || 1) * vals[i];
        }
      });
      return Object.keys(n).filter((k) => n[k][0] !== n[k][1]).sort((a, b) => (a === 'H') - (b === 'H'))
        .map((k) => `${k}: ${n[k][0]} → ${n[k][1]}`).join('; ');
    },
    /** Denklem doğru yazılınca: seyirci iyonlar ve net iyon denklemi */
    netNote(r) {
      const { sp } = this.spect(r), net = T.netIon(r);
      const sey = sp.length ? `${sp.join(' ve ')} değişmeden kalır: <b>seyirci ${sp.length > 1 ? 'iyonlardır' : 'iyondur'}</b>.` : '';
      return net ? `<span class="s6-col"><b>Net iyon denklemi:</b> <span class="s6-net">${net}</span> ${sey ? T.more('Neden?', sey) : ''}</span>` : sey && ' ' + sey;
    },
    note(t, r) {
      const crys = Object.keys(r.after).find((sid) => T.SPECIES[sid].kind === 'crystal'), pn = precipName(r);
      // seyirci iyonlar ve net iyon denklemi yalnız model doğru kurulunca yazılır; önceden görünse seçilecek iyonları söyler
      const { sp, salt } = this.spect(r), net = T.netIon(r);
      return t.miss === 'mic' ? (crys ? `${this.unitNote(crys)}${net ? `<br><b>Net iyon denklemi:</b> <span class="s6-net">${net}</span>` : ''} ${T.more('Neden?', `${T.speciesLabel(crys)} kristali, kapta gördüğün ${pn ? pn + ' ' : ''}katıdır; denklemde (k) ile yazılır.${sp.length ? ` ${salt ? salt + ' suda çözünür: ' : ''}${sp.join(' ve ')} değişmeden çözeltide kalır: <b>seyirci iyonlardır</b>.` : ''}`)}` : 'Modeldeki tanecikler, kapta gördüklerini ve denklemi tanecik düzeyinde anlatır.')
        : t.miss === 'mac' ? (crys ? `Modeldeki kristal ve denklemdeki (k) sembolü, kapta bir katı olarak görünür: ${this.colorNote(r)}` : macroSentence(r))
          : 'Katsayılar modeldeki tanecik sayılarıyla, hâl sembolleri kapta gördüklerinle eşleşir. ' + this.ionNote(r) + this.netNote(r);
    },
    /** Sıradaki göreve / son aşamaya geçiş düğmesi */
    nextBtn(block) {
      let b;
      if (this.allDone()) {
        T.App.complete(6);
        b = h('button.btn.success.pulse' + (block ? '.block' : ''), { type: 'button', text: 'Son aşama: Hatalı modeli geliştir\u00a0→' });
        b.addEventListener('click', () => T.App.go(7));
      } else {
        const nx = TASKS.findIndex((x) => !(S.data.tasks6[x.key] && S.data.tasks6[x.key].ok));
        b = h('button.btn.primary.pulse' + (block ? '.block' : ''), { type: 'button', text: 'Sıradaki göreve geç\u00a0→' });
        b.addEventListener('click', () => this.show(nx));
      }
      if (block) b.style.marginTop = '6px';
      return b;
    },
    renderStrip() { this.renderLadder(); },
    record(ok) {
      const t = TASKS[this.idx];
      const rec = S.data.tasks6[t.key] || { id: this.r.id, tries: 0, ok: false };
      if (rec.id !== this.r.id) rec.mk = false;
      rec.id = this.r.id; rec.tries = (rec.tries || 0) + 1;
      if (ok) rec.ok = true;
      S.data.tasks6[t.key] = rec;
      S.save();
      this.renderTabs();
      this.renderStrip();
      return rec;
    },
    /** Gerekçe kaydı (tahmin / model denemelerinden ayrı): ger = { ilk seçim, n deneme, ok } */
    gerYaz(key, text, ok) {
      const rec = S.data.tasks6[key], g = rec.ger && !rec.ger.ok ? rec.ger : { ilk: text, n: 0, ok: false };
      g.n++; g.ok = ok; rec.ger = g; S.save();
    },
    /** Görev cümlesi (içeriğin üstünde) ve çalışılacak alanın çerçevesi */
    taskBar(target, text, hint) {
      this._tb = { target, text, hint };
      this.setAsk(text, hint);
      // çalışılacak alan çerçeveyle işaretlenir (telefonda o bölüm sekmesi açılır)
      if (this._wh) this._wh.classList.remove('work-here');
      this._wh = target || null;
      if (target) target.classList.add('work-here');
    },
    /** Sorunun / görev cümlesinin durduğu satır; sağda açık görevin tepkimesi */
    setAsk(text, hint, kind) {
      const el = this.askEl;
      if (!el) return;
      el.className = 's6-ask' + (kind ? ' ' + kind : '');
      el.innerHTML = '';
      el.append(h('div.s6-askt', null, h('h3', { html: text }), hint ? h('p', { html: hint }) : ''), h('span.s6-rx', { text: this.r.name }));
      el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash');
    },
    /** Üretim doğruysa: sıradaki göreve geçiş */
    afterSuccess(fbEl) {
      const all = this.allDone();
      this.setAsk('Doğru! ' + NM[TASKS[this.idx].miss] + ' tamam', all ? '<b>Son aşama: Hatalı modeli geliştir</b> düğmesiyle devam et.' : '<b>Sıradaki göreve geç</b> düğmesiyle devam et.', 'ok');
      this.renderLadder();
      fbEl.appendChild(this.nextBtn(true));
      this.reveal(fbEl);
    },
    /** Dönüt dar ekranda kaydırılan kartın altında kalmasın: kaydırılabilir üst kapları sona kaydır */
    reveal(el) {
      // telefon: klavye kapanınca yerleşim değişir; dönüt alttaki düğme satırının arkasında ya da ekranın altında kalmasın
      const gor = () => {
        if (!el || !el.isConnected) return;
        const ft = el.closest('.s6-area') && el.closest('.s6-area').querySelector('.s6-foot');
        for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
          if (p.scrollHeight <= p.clientHeight + 1 || !/(auto|scroll)/.test(getComputedStyle(p).overflowY)) continue;
          const pr = p.getBoundingClientRect(), r = el.getBoundingClientRect();
          let alt = Math.min(pr.bottom, window.innerHeight);
          if (ft && !p.contains(ft)) { const f = ft.getBoundingClientRect(); if (f.top > r.top - 400 && f.left < r.right && f.right > r.left && f.top > pr.top + 60) alt = Math.min(alt, f.top); }
          const d = r.bottom + 8 - alt;
          if (d > 0) p.scrollTop += Math.min(d, Math.max(0, r.top - pr.top - 4));
        }
      };
      setTimeout(gor, 60); setTimeout(gor, 420);
      requestAnimationFrame(() => {
        let p = el && el.parentElement;
        while (p && !p.classList.contains('s6-area')) {
          if (p.scrollHeight > p.clientHeight + 1 && /(auto|scroll)/.test(getComputedStyle(p).overflowY)) p.scrollTop = p.scrollHeight;
          p = p.parentElement;
        }
      });
    },

    /* ---------- ortak sütunlar ---------- */
    colMacro(r, state, withToggle, noSentence) {
      const el = h('div.mpanel', null, h('div.pempty', { text: '' }));
      // 5. aşamadaki gibi sade başlık: kartın sol üstünde renkli noktalı küçük etiket, Önce/Sonra sağ üstte
      const col = h('div.rep-col.s6l', null, h('div.rep-h.macro', null, h('b', { text: 'Makroskobik' })));
      let tg = null;
      if (withToggle) {
        tg = h('div.target-switch.s5-ms', null,
          h('button.btn.sm.ghost', { 'data-s': 'before', text: 'Tepkime öncesi' }),
          h('button.btn.sm.ghost.on', { 'data-s': 'after', text: 'Tepkime sonrası' }));
        col.appendChild(tg);
      }
      col.appendChild(el);
      if (!noSentence) col.appendChild(h('div.small', { style: { padding: '2px 4px' }, text: macroSentence(r) }));
      return {
        col,
        mount: () => {
          const p = V().addPanel(el, { near: 0.005, minDist: 0.1, labelRoom: 0, fitPad: 1.05 });
          const mv = new T.MacroView(p, r, state);
          this.panels.push(p); this.macros.push(mv);
          if (tg) tg.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => {
            mv.setState(b.dataset.s);
            tg.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b));
          }));
          return mv;
        }
      };
    },
    colMicro(r, horiz) {
      const el = h('div.mpanel.aq', null, h('div.pempty', { text: '' }));
      const col = h('div.rep-col.s6l', null, h('div.rep-h.micro', null, h('b', { text: 'Tanecik' })), el);
      V().buyut(col);
      return {
        col,
        mount: () => { const p = V().addPanel(el, { fitPad: 1.08 }); T.microPair(p, r.before, r.after, { horiz: !!horiz }); this.panels.push(p); }
      };
    },
    colSym(r, onPick) {
      const eq = h('div.equation');
      const termEls = T.renderEquation(eq, r, onPick || null);
      const col = h('div.rep-col.s6l', null, h('div.rep-h.sym', null, h('b', { text: 'Sembolik' })),
        h('div.sym-panel', null, eq, h('div.legend', { html: '(k) katı · (s) sıvı · (g) gaz · (suda) sulu çözelti' })));
      return { col, eq, termEls };
    },
    qCol(title, sub) {
      const box = h('div.qmark', null, h('div.big-q', { text: '?' }), h('div', { style: { textAlign: 'center' }, html: '<b>' + title + '</b><br><span class="small muted">' + sub + '</span>' }));
      const col = h('div.rep-col', null, box);
      return { col, box };
    },

    /* ---------- Görev 1: tanecik modeli eksik (sade düzen) ----------
       İki kart: Karıştırmadan önce (çözeltilere göre) → Tepkimeden sonra (yeni oluşan katının yeri + çözeltide kalan iyonlar).
       Altta "Ekle" şeridi ve Kristal yap, onun altında tek satır atom sayımı. Canlandırma iki kartın arasındaki oktan açılır. */
    taskMicro(r) {
      const crys = Object.keys(r.after).find((sid) => T.SPECIES[sid].kind === 'crystal');
      if (!crys) return this.taskMicroBuilder(r);
      const M = this.mainEl;
      const need = {};
      T.SPECIES[crys].comps.forEach(([sid]) => { need[sid] = (need[sid] || 0) + 1; });
      const spect = Object.assign({}, r.after); delete spect[crys];
      const rep = (o) => Object.keys(o).flatMap((sid) => Array(o[sid]).fill(sid));
      // kayıtlı ilerleme: eklenen iyonlar ve oluşturulan kristal sayısı
      const sv = S.data.tasks6.micro && S.data.tasks6.micro.w1;
      const st = sv && sv.id === r.id ? { add: sv.add.slice(), made: sv.made || 0 } : { add: [], made: 0 };
      if (this.isDone() && st.made !== r.after[crys]) { st.add = []; st.made = r.after[crys]; }
      const save = () => { S.data.tasks6.micro = Object.assign(S.data.tasks6.micro || {}, { w1: { id: r.id, add: st.add.slice(), made: st.made } }); S.save(); };
      const afterModel = () => { const o = Object.assign({}, spect); st.add.forEach((sid) => { o[sid] = (o[sid] || 0) + 1; }); if (st.made) o[crys] = (o[crys] || 0) + st.made; return o; };
      const lbl = T.speciesLabel(crys).replace(/\(k\)$/, '');
      const ionNames = Object.keys(need).map((s) => T.speciesLabel(s));
      // benzer renkli iyonlar (K⁺, I⁻) simge ve yük işaretiyle de ayrılır: artı yuvarlak, eksi köşeli
      const pic = (sid) => {
        const q = T.totalCharge({ [sid]: 1 }), sy = (T.speciesLabel(sid).match(/^([A-Z][a-z]?)[²³⁺⁻]+$/) || [])[1];
        return h('span.s6m', { 'aria-hidden': 'true' }, h('img', { alt: '', src: V().thumb(sid) }), sy ? h('i.sy', { text: sy }) : null, q ? h('i.ch' + (q > 0 ? '.p' : '.n'), { text: q > 0 ? '+' : '−' }) : null);
      };
      const ion = (sid, o) => {
        o = o || {};
        const el = h((o.onClick ? 'button' : 'span') + '.s6i' + (T.SPECIES[sid].kind === 'crystal' ? '.cr' : ''), o.onClick ? { type: 'button', title: o.title || 'Çıkarmak için dokun' } : null,
          pic(sid), h('span.tg', { text: T.speciesLabel(sid) }));
        if (o.onClick) el.addEventListener('click', o.onClick);
        return el;
      };
      // Karıştırmadan önce: denklemdeki her girenin iyonları kendi çözeltisinde
      const groups = r.eq && r.eq.r ? r.eq.r.map((it) => ({ name: (r[it.m] && r[it.m].name) || it.f, list: it.sp.flatMap((sid) => Array(r.before[sid] || 0).fill(sid)) }))
        : [{ name: '', list: rep(r.before) }];
      const bf = h('div.s6w-card.bf', null, h('h4', { text: 'Karıştırmadan önce' }),
        h('p.s6w-ro', { text: '👁 Kaplarda olanlar · yalnızca gösterim' }),
        ...groups.map((g) => h('div.s6w-g', null, g.name ? h('span', { text: g.name }) : null, h('div.s6w-ions', null, ...g.list.map((sid) => ion(sid))))));
      const nwIons = h('div.s6w-ions'), nwLbl = h('span'), nw = h('div.s6w-g.nw', null, nwLbl, nwIons);
      const okTag = h('small');
      const af = h('div.s6w-card.af', null, h('h4', null, 'Tepkimeden sonra', okTag), nw,
        h('div.s6w-g.sp', null, h('span', { text: 'Çözeltide kalan iyonlar · değişmedi, hazır verildi' }), h('div.s6w-ions', null, ...rep(spect).map((sid) => ion(sid)))));
      const play = h('button.s6w-play', { type: 'button', 'aria-label': 'Canlandır', title: 'Model doğru olunca açılır', disabled: true, text: '▶' });
      const playLbl = h('small', { text: 'Etkileşim' });
      const mid = h('div.s6w-mid', null, h('span.arr', { text: '→', 'aria-hidden': 'true' }), play, playLbl);
      // Ekle şeridi: katıyı oluşturan iyonlar + çözeltide kalan iyonlar (karışık sırada)
      const poolIds = Array.from(new Set(Object.keys(need).concat(Object.keys(spect)).filter((sid) => T.SPECIES[sid].kind !== 'crystal')));
      const chips = T.shuffleSeed(poolIds, r.no + 7).map((sid) => {
        const b = h('button.s6w-pc', { type: 'button', title: T.SPECIES[sid].name + ' — yeni oluşan katıya ekle' },
          pic(sid), h('span', null, h('b', { text: T.speciesLabel(sid) }), h('small', { text: T.SPECIES[sid].name })));
        b.addEventListener('click', () => { if (st.add.length >= 8) { U.toast('En fazla 8 iyon ekleyebilirsin.'); return; } st.add.push(sid); changed(); fly(b); });
        return b;
      });
      // eklenen iyon şeritten hedef kutuya uçar
      const fly = (b) => {
        const to = nwIons.lastElementChild, src = b.querySelector('img');
        if (!to || !src || !to.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        const ti = to.querySelector('img') || to, a = src.getBoundingClientRect(), z = ti.getBoundingClientRect();
        if (!z.width || !a.width) return;
        const f = h('img.s6w-fly', { alt: '', src: src.src });
        Object.assign(f.style, { left: a.left + 'px', top: a.top + 'px', width: a.width + 'px', height: a.height + 'px' });
        document.body.appendChild(f);
        to.style.visibility = 'hidden';
        const dx = z.left - a.left, dy = z.top - a.top, s = z.width / a.width;
        f.style.transformOrigin = '0 0';
        const an = f.animate([{ transform: 'translate(0,0) scale(1)' },
          { transform: `translate(${dx * .5}px,${dy * .5 - 40}px) scale(${(1 + s) / 2 * 1.1})`, offset: .55 },
          { transform: `translate(${dx}px,${dy}px) scale(${s})` }], { duration: 480, easing: 'cubic-bezier(.3,.7,.3,1)' });
        const end = () => { f.remove(); to.style.visibility = ''; };
        an.onfinish = end; an.oncancel = end;
      };
      const cryBtn = h('button.btn.s6w-cry', { type: 'button', text: '⬚ Kristal yap' });
      const pool = h('div.s6w-pool', null, h('b', null, '↑ Ekle', h('small', { text: ' · dokun, yeni oluşan katıya gider' })), ...chips, cryBtn);
      const cnt = h('div.s6w-cnt');
      const chk = h('button.btn.primary', { type: 'button', text: 'Kontrol et' });
      const tip = h('button.btn.ghost.s6w-tip', { type: 'button', text: '💡 İpucu' });
      const msg = h('div.s6-msg');
      const foot = h('div.s6-foot', null, msg, tip, chk);
      M.append(h('div.s6w', null, bf, mid, af, pool, cnt), foot);
      this.taskBar(null, 'Kaptaki ' + (precipName(r) ? precipName(r) + ' ' : '') + 'katıyı iyonlarından oluştur', '');
      const todoEl = h('ol.s6w-todo', { 'aria-label': 'Yapılacaklar' });
      const askT = this.askEl && this.askEl.querySelector('.s6-askt');
      if (askT) { const p = askT.querySelector('p'); if (p) p.remove(); askT.appendChild(todoEl); }
      const setMsg = (kind, html) => { msg.className = 's6-msg' + (kind ? ' ' + kind : ''); msg.innerHTML = html || ''; };
      const units = () => Math.min(...Object.keys(need).map((s) => Math.floor(st.add.filter((x) => x === s).length / need[s])));
      const rec1 = S.data.tasks6.micro, waits = () => !!(rec1 && rec1.mk && rec1.id === r.id) && !this.isDone();
      let done = this.isDone() || (waits() && st.made === r.after[crys]);
      let paint = () => {
        // yeni oluşan katı bölümü
        nwIons.innerHTML = '';
        for (let i = 0; i < st.made; i++) nwIons.appendChild(ion(crys, done ? null : { title: 'Kristali iyonlarına ayırmak için dokun', onClick: () => { st.made--; Object.keys(need).forEach((s) => { for (let k = 0; k < need[s]; k++) st.add.push(s); }); changed(); } }));
        st.add.forEach((sid, i) => nwIons.appendChild(ion(sid, done ? null : { onClick: () => { st.add.splice(i, 1); changed(); } })));
        const empty = !st.made && !st.add.length;
        if (empty) nwIons.appendChild(h('span.s6w-slot', null, h('i', { text: '↓', 'aria-hidden': 'true' }), 'Alttaki iyonlara dokun, katıyı oluşturanları ekle'));
        nwLbl.innerHTML = '<b>Yeni oluşan katı</b>';
        nw.classList.toggle('wait', empty && !done);
        nw.classList.toggle('cr', st.made > 0);
        af.classList.toggle('made', done);
        okTag.textContent = done ? '✓ Model doğru' : '';
        chips.forEach((b) => { b.disabled = done; });
        cryBtn.disabled = done || (!st.add.length);
        cryBtn.classList.toggle('primary', !done && units() >= 1);
        play.disabled = !done; play.classList.toggle('pulse', done && !this._played1);
        play.title = done ? 'Tanecikler etkileşirken: canlandır' : 'Model doğru olunca açılır';
        playLbl.textContent = done ? 'Canlandır' : 'Etkileşim';
        // atom sayımı
        const cb = T.countAtoms(r.before), ca = T.countAtoms(afterModel()), act = st.add.length > 0 || st.made > 0;
        const els = T.EL_ORDER.filter((e) => cb[e] || ca[e]);
        const qb = T.totalCharge(r.before), qa = T.totalCharge(afterModel());
        const allEq = els.every((e) => (cb[e] || 0) === (ca[e] || 0));
        cnt.innerHTML = '<b>Atom sayımı</b>' + els.map((e) => { const b = cb[e] || 0, a = ca[e] || 0;
          return `<span class="${!act ? '' : a === b ? 'good' : 'bad'}" title="${T.ELEMENTS[e].name}"><i style="background:${U.hex(T.ELEMENTS[e].color)}"></i>${e} <em>${b} → ${a}</em></span>`; }).join('')
          + `<span class="${!act ? '' : qa === qb ? 'good' : 'bad'}" title="İyon yüklerinin toplamı"><b aria-hidden="true">±</b>Toplam yük <em>${T.fmtCharge(qb)} → ${T.fmtCharge(qa)}</em></span>`
          + `<span class="hint">${act && allEq ? 'Atom türleri değişmez · sayılar korunur' : 'Denklemde <b>(k)</b> ile yazılan maddeye bak'}</span>`;
        // yapılacaklar
        const L = [['Katıyı oluşturan iyonları ekle', st.add.length > 0 || st.made > 0], ['Kristal yap', st.made > 0], ['Kontrol et', done]];
        const cur = L.findIndex((x) => !x[1]);
        todoEl.innerHTML = L.map((x, i) => `<li class="${x[1] ? 'ok' : i === cur ? 'now' : ''}"${i === cur ? ' aria-current="step"' : ''}><i>${x[1] ? '✓' : i + 1}</i><span>${x[0]}</span></li>`).join('');
        chk.style.display = tip.style.display = done ? 'none' : '';
      };
      const changed = () => { setMsg('', ''); save(); paint(); };
      cryBtn.addEventListener('click', () => {
        const u = units();
        if (u < 1) { T.Audio.error(); setMsg('warn', `Kristal yüksüzdür: artı ve eksi yükler eşitlenmeli. ${ionNames.join(' ve ')} iyonlarından kaçar tane gerekir?`); return; }
        Object.keys(need).forEach((s) => { for (let k = 0; k < need[s] * u; k++) st.add.splice(st.add.indexOf(s), 1); });
        st.made += u;
        T.Audio.success(); save(); paint();
        setMsg('ok', `${this.lattice(crys, u)} Şimdi <b>Kontrol et</b>.`);
      });
      // telefonda atom sayımı satırı yok: toplam yük sonuç kutusunda yazar
      const yuk = ` <span class="s6-yuk"><b>Toplam yük:</b> ${T.fmtCharge(T.totalCharge(r.before))} → ${T.fmtCharge(T.totalCharge(r.after))}.</span>`;
      /** Doğru modelden sonra: seyirci iyonlar neden çözeltide kaldı? Doğru yanıtla görev tamamlanır. */
      const askWhy = () => {
        const { sp, salt } = this.spect(r), two = sp.join(' ve ');
        if (!sp.length || !salt) { finish(); return; }
        const okMsg = () => setMsg('ok', `<b>✓ Tanecik modeli doğru.</b>${yuk} <span class="s6-lg">${lbl}(k) kristali, kapta gördüğün katıdır. ${this.unitNote(crys)}</span>`);
        okMsg();
        this.setAsk('Doğru! Son adım: nedenini seç', '', 'ok');
        const opts = h('div.s6-mqo', { role: 'group', 'aria-label': 'Neden seçenekleri' });
        const box = h('div.s6-mq', null, h('b', { text: `${two} neden çözeltide kaldı?` }), opts);
        T.shuffleSeed([
          [`${salt} suda çözünür; bu karışımda katı oluşturmazlar.`],
          ['Yükleri olmadığı için hiçbir iyonla etkileşmezler.', `Etiketlerine bak: ${two} yüklü taneciklerdir.`],
          [`${lbl} örgüsünün içinde yer alırlar.`, `Örgüde yalnız ${ionNames.join(' ve ')} var. ${two} çözeltide ayrı ayrı duruyor.`]
        ], r.no + 7).forEach((o) => {
          const b = h('button.opt', { type: 'button', text: o[0] });
          b.addEventListener('click', () => {
            opts.querySelectorAll('.opt').forEach((x) => x.classList.remove('wrong'));
            this.gerYaz('micro', o[0], !o[1]);
            if (o[1]) { void b.offsetWidth; b.classList.add('wrong'); T.Audio.error(); setMsg('warn', '<b>✗ Tekrar düşün.</b> ' + o[1]); return; }
            T.Audio.success(); box.remove(); finish();
          });
          opts.appendChild(b);
        });
        M.querySelector('.s6w').appendChild(box);
        this.reveal(box);
      };
      const finish = () => {
        const rec = S.data.tasks6.micro; rec.ok = true; rec.mk = false; S.save();
        this.renderTabs(); success();
      };
      const success = () => {
        setMsg('ok', `<b>✓ Tanecik modeli doğru.</b>${yuk} ${this.note(TASKS[this.idx], r)}`);
        this.afterSuccess(foot);
        const nb = foot.lastElementChild; if (nb) nb.classList.remove('block');
      };
      let tipN = 0;
      tip.addEventListener('click', () => {
        const pairs = Object.keys(need).map((s) => `${need[s] > 1 ? need[s] + ' × ' : ''}${T.speciesLabel(s)}`).join(' ve ');
        const coef = (r.eq && r.eq.p || []).find((p) => p.sp && p.sp[0] === crys);
        const T3 = [r.afterHint || `Denklemde (k) ile yazılan madde ${lbl}. Formülü hangi iyonları gösteriyor?`,
          `${lbl} kristalinin bir birimi: ${pairs}. Kristal yüksüzdür, artı ve eksi yükler eşitlenir.`,
          `Denklemde ${coef && coef.c > 1 ? coef.c + ' ' : ''}${lbl}(k) var: ${coef && coef.c > 1 ? 'bu kadar kristal birimi gerekir.' : 'bir kristal birimi yeter.'}`];
        setMsg('tip', '💡 ' + T3[tipN % T3.length]); tipN++;
        T.State.data.hintsUsed.after = Math.max(T.State.data.hintsUsed.after || 0, Math.min(tipN, 3)); S.save();
      });
      chk.addEventListener('click', () => {
        const model = { before: Object.assign({}, r.before), after: afterModel() };
        const res = T.Eval.checkModel(model, { before: r.before, after: r.after });
        const rec = this.record(false); // görev, neden sorusu da doğru yanıtlanınca tamamlanır
        if (res.pass) {
          rec.mk = true; S.save();
          T.Audio.success(); done = true; paint();
          askWhy();
        } else if (st.add.length && !st.made && units() >= 1) {
          T.Audio.error(); setMsg('warn', 'İyonları ekledin. İyon örgüsünü oluşturmak için <b>⬚ Kristal yap</b> düğmesine bas.');
        } else {
          T.Audio.error();
          setMsg('warn', '<b>' + res.fb.title + '</b> ' + res.fb.text + (rec.tries >= 3 ? ' <span class="small">İpucu: Denklemde <b>(k)</b> ile gösterilen madde kristal olarak, <b>(suda)</b> ile gösterilen tuz, kuvvetli asit ve kuvvetli bazlar ayrı iyonlar olarak yer alır.</span>' : ''));
        }
      });
      // Canlandırma: iki kartın üstünde açılan 3B pencere
      play.addEventListener('click', () => {
        if (!done) return;
        this._played1 = true; play.classList.remove('pulse');
        const wrap = M.querySelector('.s6w');
        const old = wrap.querySelector('.s6w-anim'); if (old) old.remove();
        const el = h('div.mpanel.aq.s6w-ap', null, h('div.pempty', { text: '' }));
        const cap = h('div.s6w-cap', { text: 'Tanecikler etkileşiyor, atomlar yeni düzenine geçiyor…' });
        const close = h('button.btn.sm', { type: 'button', text: 'Kapat' });
        const ov = h('div.s6w-anim', null, h('div.s6w-ah', null, h('b', { text: 'Tanecikler etkileşirken' }), close), el, cap);
        wrap.appendChild(ov);
        const p = V().addPanel(el, { fitPad: 1.1 });
        this.panels.push(p);
        const R = new T.Rearranger(p, r.before, r.after, { duration: 5.5 });
        p.onUpdate((dt) => R.update(dt));
        p.fit(true, R.fitBoth());
        R.play(() => { cap.innerHTML = '✓ Atomlar yeniden düzenlendi. Sonuç, <b>Tepkimeden sonra</b> modelinle aynı.'; });
        close.addEventListener('click', () => {
          R.dispose(); V().removePanel(p);
          this.panels = this.panels.filter((x) => x !== p);
          ov.remove();
        });
      });
      // yer bolsa tanecikleri büyüt (lg, md), darsa kademeli küçült (sm → xs)
      const wrapEl = M.querySelector('.s6w');
      const over = () => [...wrapEl.querySelectorAll('.s6w-g')].some((g) => g.scrollHeight > g.clientHeight + 1 || g.scrollWidth > g.clientWidth + 1);
      const fitSize = () => {
        if (!wrapEl.isConnected) { ro.disconnect(); return; }
        wrapEl.classList.remove('lg', 'md', 'sm', 'xs');
        if (over()) { wrapEl.classList.add('sm'); if (over()) { wrapEl.classList.remove('sm'); wrapEl.classList.add('xs'); } }
        else { wrapEl.classList.add('lg'); if (over()) { wrapEl.classList.replace('lg', 'md'); if (over()) wrapEl.classList.remove('md'); } }
      };
      const ro = new ResizeObserver(() => fitSize());
      // yatay telefonda .s6w kutusuz (display: contents) olur: boyut değişimi kapsayıcıdan izlenir
      ro.observe(M);
      const paint0 = paint; paint = () => { paint0(); fitSize(); };
      paint();
      if (this.isDone()) success(); else if (done) askWhy();
    },

    /* ---------- Görev 1 (kristal içermeyen tepkimeler için eski kurucu) ---------- */
    taskMicroBuilder(r) {
      const A = this.mainEl;
      const m = this.colMacro(r, 'after', false, true), s = this.colSym(r);
      s.col.querySelector('.sym-panel').appendChild(h('div.small', { style: { textAlign: 'center', color: 'var(--macro-ink)' }, text: '👁 ' + macroSentence(r) }));
      const strip = h('div.given-strip', null, m.col, s.col);
      A.appendChild(strip);
      m.mount();
      const holder = h('div', { style: { flex: '1', minHeight: '0', display: 'flex', flexDirection: 'column' } });
      A.appendChild(holder);
      // Yeni oluşan katı (kristal) havuzda hazır gelmez: öğrenci iyonlarını ekler, "Kristal yap" ile birleştirir.
      // Çözeltide kalan (seyirci) iyonlar Sonra bölümünde hazır durur.
      const crys = Object.keys(r.after).find((sid) => T.SPECIES[sid].kind === 'crystal');
      const need = {};
      if (crys) T.SPECIES[crys].comps.forEach(([sid]) => { need[sid] = (need[sid] || 0) + 1; });
      const spect = Object.assign({}, r.after);
      if (crys) delete spect[crys];
      const model = { before: Object.assign({}, r.before), after: crys ? Object.assign({}, spect) : {} };
      const prev = S.data.tasks6.micro && S.data.tasks6.micro.model;
      if (prev && prev.id === r.id) model.after = Object.assign({}, prev.after);
      let touched = !!(prev && prev.id === r.id);
      let pool = r.pool.slice();
      if (crys) {
        pool = pool.filter((sid) => T.SPECIES[sid].kind !== 'crystal');
        Object.keys(need).concat(Object.keys(spect)).forEach((sid) => { if (pool.indexOf(sid) < 0) pool.push(sid); });
      }
      this.builder = new T.Builder(holder, {
        reaction: r, pool: T.shuffleSeed(pool, r.no + 7), model, lockBefore: true, showCounter: true,
        counterIdle: () => crys && !touched,
        onChange: () => {
          touched = true;
          S.data.tasks6.micro = Object.assign(S.data.tasks6.micro || {}, { model: { id: r.id, after: model.after } }); S.save();
          updCrys();
        }
      });
      const fb = h('div');
      this.builder.rightSlot.appendChild(fb);
      const lbl = crys ? T.speciesLabel(crys) : '';
      this.taskBar(this.builder.regEl.after, crys ? 'Yeni katıyı iyonlarından oluştur' : 'Tepkime sonrasındaki tanecikleri yerleştir',
        crys ? `Deneyin sonucu ve denklem verildi; tepkime öncesi ve çözeltide kalan iyonlar hazır. Havuzdan katıyı oluşturan iyonları <b>Tepkime sonrası</b> bölümüne ekle, <b>⬚ Kristal yap</b> ile birleştir, sonra <b>Modelimi kontrol et</b>.`
          : `Deneyin sonucu ve denklem verildi, tepkime öncesi tanecikler hazır. Bitince sağdaki <b>Modelimi kontrol et</b> düğmesine bas.`);
      // ⬚ Kristal yap: iyonlar doğru oranda olunca açılır; oran yanlışsa yük dengesine yönlendirir
      const crysBox = h('div.s6-crys');
      const crysBtn = h('button.btn.block.s6-crys-btn', { type: 'button', text: '⬚ Kristal yap' });
      const crysNote = h('p.s6-crys-note');
      crysBox.append(crysBtn, crysNote);
      const ionNames = Object.keys(need).map((s) => T.speciesLabel(s));
      const units = () => Math.min(...Object.keys(need).map((s) => Math.floor((model.after[s] || 0) / need[s])));
      const updCrys = () => {
        if (!crys) return;
        const u = units(), anyIon = Object.keys(need).some((s) => model.after[s]), hasCrys = !!model.after[crys];
        crysBtn.classList.toggle('primary', u >= 1);
        crysBtn.classList.toggle('ghost', u < 1);
        crysNote.innerHTML = u >= 1 ? `İyonlar hazır: <b>⬚ Kristal yap</b> ile iyon örgüsünü oluştur.`
          : hasCrys ? `✓ ${lbl} kristali oluştu.`
            : anyIon ? `Kristal yüksüzdür: artı ve eksi yükler eşitlenmeli. ${ionNames.join(' ve ')} iyonlarından kaçar tane gerekir?`
              : `Kapta yeni oluşan katı hangi iyonlardan oluşur? Denklemde <b>(k)</b> ile yazılan maddeye bak.`;
      };
      crysBtn.addEventListener('click', () => {
        const u = units();
        if (u < 1) { T.Audio.error(); crysNote.classList.remove('shake'); void crysNote.offsetWidth; crysNote.classList.add('shake'); return; }
        Object.keys(need).forEach((s) => { model.after[s] -= need[s] * u; if (!model.after[s]) delete model.after[s]; });
        model.after[crys] = (model.after[crys] || 0) + u;
        T.Audio.success();
        this.builder._changed('after');
        U.toast(this.lattice(crys, u), 1800);
      });
      // sayaçın hemen altında (ipucu kutusunun üstünde): kaydırmadan görünsün
      if (crys) { this.builder.rightEl.insertBefore(crysBox, this.builder.hintEl.isConnected ? this.builder.hintEl : this.builder.rightSlot); updCrys(); }
      const chk = h('button.btn.primary.block', { text: '✓ Modelimi kontrol et', style: { marginTop: '8px' } });
      this.builder.rightSlot.insertBefore(chk, fb);
      chk.addEventListener('click', () => {
        const res = T.Eval.checkModel(model, { before: r.before, after: r.after });
        fb.innerHTML = '';
        const rec = this.record(res.pass);
        if (res.pass) {
          T.Audio.success();
          fb.appendChild(h('div.feedback.ok', { html: '<b>✓ Tanecik modeli doğru</b>Makroskobik gözlemi ve denklemi tanecik düzeyine çevirdin.' }));
          this.builder.playMid();
          this.afterSuccess(fb);
        } else {
          T.Audio.error();
          let extra = '';
          if (rec.tries >= 3) extra = '<br><span class="small">İpucu: Denklemde <b>(k)</b> ile gösterilen madde kristal olarak, <b>(suda)</b> ile gösterilen tuz, kuvvetli asit ve kuvvetli bazlar ayrı iyonlar olarak yer alır.</span>';
          fb.appendChild(h('div.feedback.' + res.fb.kind, { html: '<b>' + res.fb.title + '</b>' + res.fb.text + extra }));
        }
      });
    },

    /* ---------- Görev 2: makroskobik eksik ----------
       Öğrenci gözlemi kendi cümlesiyle yazar (üretim). Ölçütler: Ne oluşur? · Rengi? ve Nerede? (çökelekte, isteğe bağlı).
       Renk denklemden ve modelden çıkarılamaz: istenmez, yanlış yazılırsa da yanıt geçer; gerçek renk sonuçta gösterilir.
       İki farklı yanlış yanıttan sonra "Seçeneklerden seç" açılır; kimse takılı kalmaz.
       Kayıt: yz yazarak, sc seçenekle deneme sayısı; yol = 'kendi' (ilk cümlesi doğru) · 'ipucu' (ipucundan sonra kendi
       cümlesiyle) · 'secenek' (seçenekleri açtıktan sonra). Özet ve rapor bunu T.predictNote ile yazar.
       Doğru tahminden (td) sonra gerekçe ayrı sorulur ve ayrı saklanır (ger); görev gerekçeyle tamamlanır. */
    predictCheck(text, r) {
      const ev = r.evidence || { need: [], wrong: [] }, type = r.obs.type;
      const pos = (spec) => spec.split('|').some((g) => T.Eval.mention(text, g) === 'pos');
      const norm = U.normTR(text);
      const wrongSaid = (ev.wrong || []).filter((g) => pos(g) && !(g === 'GAS' && type === 'gas'));
      // "katı bir madde oluşur" gibi serbest ifadeler de çökelek sayılır
      const solidSaid = type === 'precipitate' && /katı[^.,;!?]*?(oluş|meydana|birik|görül|çök)/.test(norm) && !/katı[^.,;!?]*?(oluşmaz|oluşmadı|görülmez|yok)/.test(norm);
      const kind = wrongSaid.length ? 'n' : ((ev.need.length && ev.need.every(pos)) || solidSaid ? 'y' : 'n');
      const res = { kind, wrongSaid, color: null, where: null, words: U.wordCount(text) };
      if (type === 'precipitate') {
        const pn = U.normTR(precipName(r) || '');
        const right = COLOR_WORDS.filter((c) => pn.includes(c));
        if (right.length) {
          const said = COLOR_WORDS.filter((c) => norm.includes(c));
          const ok = right.some((c) => norm.includes(c)) || (right.indexOf('beyaz') >= 0 && norm.includes('süt'));
          res.color = ok ? 'y' : said.length ? 'x' : 'n';
        }
        res.where = /dib|dipte|çök/.test(norm) ? 'y' : null;
      }
      res.pass = res.words >= 2 && res.kind === 'y'; // "Katı oluşur." yeterlidir
      return res;
    },
    taskMacro(r) {
      const A = this.mainEl;
      const q = this.qCol('Makroskobik gözlem', 'Kapta ne görürsün?');
      const mi = this.colMicro(r, LAND()), s = this.colSym(r);
      // verilen iki gösterim solda, üretilecek olan en sonda.
      // 3A (yatay telefon): denklem üstte tek satır şerit, altta tanecik (öncesi → sonrası yan yana) ve yazma kartı
      mi.col.classList.add('s6-mi'); s.col.classList.add('s6-strip'); q.col.classList.add('s6-q');
      const grid = h('div.grid-tasks.k3a', null, mi.col, s.col, q.col);
      A.appendChild(grid);
      mi.mount();
      const type = r.obs.type, correct = macroSentence(r), solid = type === 'precipitate';
      const rec0 = S.data.tasks6.macro;
      const fb = h('div');
      const showResult = () => {
        const el = h('div.mpanel', { style: { minHeight: '170px', flex: '1' } }, h('div.pempty', { text: '' }));
        q.box.innerHTML = '';
        q.box.classList.add('s6-done');
        q.box.appendChild(h('div.rep-h.macro.s6q', null, h('b', { text: 'Makroskobik' })));
        q.box.appendChild(el);
        q.box.appendChild(fb);
        const p = V().addPanel(el, { near: 0.005, minDist: 0.1, labelRoom: 0, fitPad: 1.05 });
        this.panels.push(p); this.macros.push(new T.MacroView(p, r, 'after'));
      };
      // geçiş düğmesi kartın altında durur: sonuç yazısı uzasa da görünür kalır
      const ilerle = () => {
        const ft = h('div.s6-foot.s6-qfoot', null, h('div.s6-msg'));
        A.appendChild(ft);
        this.afterSuccess(ft);
        ft.lastElementChild.classList.remove('block'); ft.lastElementChild.style.marginTop = '';
        this.reveal(fb);
      };
      const success = (msg) => {
        T.Audio.success();
        const qf = A.querySelector('.s6-qfoot'); if (qf) qf.remove();
        fb.innerHTML = '';
        fb.appendChild(h('div.feedback.ok', { html: '<b>✓ Tahmin ve gerekçe doğru</b>' + msg }));
        showResult();
        ilerle();
      };
      const sonuc = () => { const m = S.data.tasks6.macro, x = m.yol !== 'secenek' && this.predictCheck(m.text || '', r).color === 'x'; return solid ? this.colorNote(r, x) : 'Modelde ve denklemde gördüğünü kapta gözlenecek değişime çevirdin.'; };
      /** Doğru tahminden sonra gerekçe ayrı sorulur. Renk burada söylenmez; sonuçta gözlem olarak verilir. */
      const askReason = () => {
        const k = T.eqTerms(r).find((t) => t.side === 'p' && t.s === 'k'), m = S.data.tasks6.macro;
        const bitti = () => { m.ok = true; S.save(); this.renderTabs(); success(sonuc()); };
        if (!k) { bitti(); return; }
        const qf = A.querySelector('.s6-qfoot'); if (qf) qf.remove();
        this.taskBar(q.box, 'Tahminin doğru! Son adım: nedenini seç', '');
        this.askEl.classList.add('ok');
        const soz = m.yol !== 'secenek' ? (m.text || '').trim() : '';
        const opts = h('div.opt-list.s6-opts', { role: 'group', 'aria-label': 'Gerekçe seçenekleri' });
        q.box.innerHTML = ''; fb.innerHTML = '';
        q.box.classList.add('s6-pred');
        q.box.append(
          h('div.rep-h.macro.s6q', null, h('b', { text: 'Makroskobik' })),
          h('div.s6-tah', null, h('b', { text: '✓ Doğru tahmin' }), soz ? h('span', { text: '“' + (soz.length > 90 ? soz.slice(0, 88) + '…' : soz) + '”' }) : null),
          h('div.s6-qt', { text: 'Denklemdeki (k) hâl simgesi tahminini nasıl destekler?' }), opts, fb);
        T.shuffleSeed([
          [`${k.f} ürününün katı hâlde oluştuğunu gösterir.`],
          [`${k.f} ürününün çözünmüş hâlde kaldığını gösterir.`, 'Çözünmüş maddeler denklemde <b>(suda)</b> ile yazılır.'],
          [`${k.f} ürününün hangi renkte olduğunu gösterir.`, 'Hâl simgesi renk bilgisi vermez. Renk gözlemle öğrenilir.']
        ], r.no + 5).forEach((o) => {
          const b = h('button.opt', { type: 'button', text: o[0] });
          b.addEventListener('click', () => {
            opts.querySelectorAll('.opt').forEach((x) => x.classList.remove('wrong'));
            this.gerYaz('macro', o[0], !o[1]);
            if (!o[1]) { bitti(); return; }
            void b.offsetWidth; b.classList.add('wrong'); T.Audio.error();
            fb.innerHTML = '';
            fb.appendChild(h('div.feedback.warn', { html: '<b>Tekrar düşün</b>' + o[1] }));
            this.reveal(fb);
          });
          opts.appendChild(b);
        });
        // kart kısaysa (yatay telefon): soru görünür kalsın, seçenekler altında kaydırılır
        if (q.box.scrollHeight > q.box.clientHeight + 1 && /(auto|scroll)/.test(getComputedStyle(q.box).overflowY)) setTimeout(() => { const s = q.box.querySelector('.s6-qt'); if (s) q.box.scrollTop += s.getBoundingClientRect().top - q.box.getBoundingClientRect().top - 8; }, 80);
        else this.reveal(opts);
      };
      if (rec0 && rec0.td && !rec0.ok && rec0.id === r.id) { askReason(); return; }
      // daha önce doğru yapıldıysa sonucu göster
      if (rec0 && rec0.ok && rec0.id === r.id) {
        this.taskBar(q.box, 'Gözlem tahmini tamam', `Tahminin doğruydu.`);
        fb.appendChild(h('div.feedback.ok', { html: '<b>✓ Doğru tahmin</b>' + (this.colorNote(r) || correct) }));
        showResult();
        ilerle();
        return;
      }
      this.taskBar(q.box, 'Kapta ne gözlenir? Kendi cümlenle yaz',
        `Tanecik modeli ve denklem verildi. Bu iki çözelti karışınca kapta ne görürsün? Yaz ve <b>Tahminimi kontrol et</b>.`);
      q.box.innerHTML = '';
      q.box.classList.add('s6-pred');
      const ta = h('textarea.s6-ta', { rows: 3, placeholder: 'Karışınca kapta ne oluşur? Bir cümleyle yaz.', 'aria-label': 'Gözlem tahminin' });
      if (rec0 && rec0.id === r.id && rec0.text) ta.value = rec0.text;
      ta.addEventListener('input', () => {
        const rc = S.data.tasks6.macro && S.data.tasks6.macro.id === r.id ? S.data.tasks6.macro : { id: r.id, tries: 0, ok: false };
        rc.text = ta.value; S.data.tasks6.macro = rc; S.save();
      });
      const crit = h('div.s6-crit');
      const chips = [{ k: 'kind', t: 'Ne oluşur?' }];
      if (type === 'precipitate' && precipName(r)) chips.push({ k: 'color', t: 'Rengi?', opt: true });
      if (type === 'precipitate') chips.push({ k: 'where', t: 'Nerede?', opt: true });
      const renderCrit = (res) => {
        crit.innerHTML = '';
        chips.forEach((c) => {
          const v = res && c.k !== 'color' ? res[c.k] : null; // renk değerlendirilmez
          const cls = v === 'y' ? '.y' : (v === 'n' || v === 'x') && !c.opt ? '.n' : c.opt ? '.opt' : '';
          const txt = v === 'y' ? '✓ ' + (c.k === 'kind' ? 'Ne oluşur' : 'Nerede') : c.t + (c.opt ? ' (isteğe bağlı)' : '');
          crit.appendChild(h('span' + cls, { text: txt }));
        });
      };
      renderCrit(null);
      const chk = h('button.btn.primary.s6-chk', { text: 'Tahminimi kontrol et' });
      const alt = h('button.s6-alt', { type: 'button', text: 'Seçeneklerden seç', hidden: true });
      const optWrap = h('div.opt-list.s6-opts', { hidden: true });
      q.box.append(
        h('div.rep-h.macro.s6q', null, h('b', { text: 'Makroskobik' })),
        h('div.s6-qt', { text: 'Bu iki çözelti karışınca kapta ne görürsün?' }),
        ta, crit, solid ? h('p.s6-cn', { text: '🎨 Modeldeki renkler atomları ayırt etmek içindir; maddenin gerçek rengini göstermez.' }) : null, fb, optWrap);
      // düğme satırı Görev 1'deki gibi ızgaranın altında: telefonda kartlar kayarken hep görünür
      const qFoot = h('div.s6-foot.s6-qfoot', null, h('div.s6-msg'), alt, chk);
      A.appendChild(qFoot);
      const KIND_HINT = {
        precipitate: 'Tanecik modelinde tepkime sonrası bir kristal var. Denklemde <b>(k)</b> ile yazılan madde kapta nasıl görünür?',
        gas: 'Tepkime sonrası modelde bir gaz molekülü var. Denklemde <b>(g)</b> ile yazılan madde kapta nasıl görünür?',
        heat: 'Denklemde ne katı ne gaz var. Gözle görülmeyen bir değişimi hangi ölçüm aracı gösterir?',
        smoke: 'Denklemde katı hâlde oluşan madde kabın ağzında nasıl görünür?'
      };
      // yol kaydı; eski kayıtta (yz yoksa) önceki denemeler yazarak yapılmış sayılır
      const say = (ok, sec) => {
        const rec = this.record(false); // görev, gerekçe de doğru seçilince tamamlanır
        if (ok) rec.td = true;
        if (rec.yz == null) rec.yz = rec.tries - 1;
        if (sec) rec.sc = (rec.sc || 0) + 1; else rec.yz++;
        if (ok) rec.yol = sec || rec.gor ? 'secenek' : rec.yz > 1 ? 'ipucu' : 'kendi';
        S.save();
        return rec;
      };
      chk.addEventListener('click', () => {
        const res = this.predictCheck(ta.value, r);
        fb.innerHTML = '';
        // değişmeyen yanlış cümle yeni deneme sayılmaz (seçenekler düşünmeden açılmasın)
        const son = S.data.tasks6.macro, nt = U.normTR(ta.value).trim();
        if (!res.pass && son && son.id === r.id && son.last && son.last === nt) {
          renderCrit(res);
          fb.appendChild(h('div.feedback.warn', { html: '<b>Aynı cümle</b>Cümleni değiştirip yeniden dene. ' + (KIND_HINT[type] || '') }));
          this.reveal(fb);
          return;
        }
        // yalnız tek sözcük sayılmaz; "Gaz çıkar." gibi kısa ama yanlış tahmin denemedir (rapor "ilk cümlesinde" demesin)
        if (res.words < 2 && !res.pass) {
          fb.appendChild(h('div.feedback.warn', { html: '<b>Biraz daha ayrıntı</b>Tahminini tam bir cümleyle yaz: Karışınca kapta ne oluşur?' }));
          this.reveal(fb);
          return;
        }
        renderCrit(res);
        const rec = say(res.pass);
        rec.text = ta.value; rec.last = nt; S.save();
        if (res.pass) { T.Audio.success(); askReason(); return; }
        T.Audio.error();
        const msg = KIND_HINT[type] || 'Modelde tepkime öncesi ve sonrası aynı mı? Yeni bir tür oluşuyor mu?';
        fb.appendChild(h('div.feedback.warn', { html: '<b>Tekrar düşün</b>' + msg }));
        if (rec.tries >= 2) alt.hidden = false;
        this.reveal(fb);
      });
      // yedek: seçenekler (2 denemeden sonra)
      // seçeneklerde renk geçmez (modelden bulunamaz) ve dördü benzer uzunluktadır (doğru yanıt uzunluğundan belli olmasın)
      const right = solid ? 'Karışımda bir katı (çökelek) oluşur.' : correct;
      const opts = [right, 'Karışımda gaz kabarcıkları oluşur.', 'Karışım berrak kalır ve ısınır.', 'Karışımda hiçbir değişim olmaz.'];
      T.shuffleSeed(opts, r.no + 11).forEach((txt) => {
        const b = h('button.opt', { text: txt });
        b.addEventListener('click', () => {
          optWrap.querySelectorAll('.opt').forEach((x) => x.classList.remove('wrong'));
          const ok = txt === right;
          say(ok, true);
          if (ok) { T.Audio.success(); askReason(); return; }
          b.classList.add('wrong'); T.Audio.error();
        });
        optWrap.appendChild(b);
      });
      alt.addEventListener('click', () => { const g = S.data.tasks6.macro; if (g) { g.gor = true; S.save(); } optWrap.hidden = false; alt.hidden = true; ta.hidden = true; crit.hidden = true; chk.hidden = true; fb.innerHTML = ''; });
      if (rec0 && rec0.id === r.id && rec0.tries >= 2) alt.hidden = false;
    },

    /* ---------- Görev 3: sembolik eksik ---------- */
    taskSym(r) {
      const A = this.mainEl;
      const m = this.colMacro(r, 'after', true), mi = this.colMicro(r, LAND());
      const q = this.qCol('Sembolik gösterim', 'Katsayı ve hâl seç');
      this.taskBar(q.box, 'Denklemdeki katsayıları ve fiziksel hâlleri seç',
        `Deneyin sonucu ve tanecik modeli verildi. Katsayıları tanecik modelindeki sayılardan bulabilirsin.`);
      // 3B (yatay telefon): verilen iki gösterim solda küçük önizleme (⤢ ile büyür), denklem kartı sağda geniş
      const grid = h('div.grid-tasks.k3b', null, m.col, mi.col, q.col);
      q.col.classList.add('s6-q');
      V().buyut(m.col, { dikey: false });
      A.appendChild(grid);
      m.mount(); mi.mount();
      q.box.innerHTML = '';
      q.box.style.justifyContent = 'flex-start';
      q.box.appendChild(h('div.rep-h.sym.s6q', null, h('b', { text: 'Sembolik' })));
      const fill = h('div.eq-fill');
      const terms = T.eqTerms(r).filter((t) => !t.cat);
      const ctl = {};
      // yarıda bırakılan seçimler geri gelir (tamamlanan görev yeniden açılınca boş başlar)
      const d0 = S.data.eq6, eski = d0 && d0.id === r.id && !this.isDone() ? d0.v : {};
      const sakla = () => { const v = {}; terms.forEach((t) => { v[t.key] = [ctl[t.key].c.value, ctl[t.key].st.value]; }); S.data.eq6 = { id: r.id, v }; S.save(); };
      const mkTerm = (t) => {
        const c = h('select.coef', { 'aria-label': t.f + ' katsayısı' }, ...[1, 2, 3, 4].map((n) => h('option', { value: String(n), text: String(n) })));
        const st = h('select.state', { 'aria-label': t.f + ' fiziksel hâli' }, h('option', { value: '', text: '(?)' }), ...['k', 's', 'g', 'suda'].map((x) => h('option', { value: x, text: '(' + x + ')' })));
        const el = h('span.term', null, c, h('span', { text: t.f }), st);
        ctl[t.key] = { c, st, el, t };
        if (eski[t.key]) { c.value = eski[t.key][0]; st.value = eski[t.key][1]; }
        [c, st].forEach((x) => x.addEventListener('change', () => { el.classList.remove('bad', 'good'); sakla(); }));
        return el;
      };
      const rs = terms.filter((t) => t.side === 'r'), ps = terms.filter((t) => t.side === 'p');
      const glue = (sel, c, t) => h('span.eq-glue', null, h(sel, { text: c }), mkTerm(t)); // işaret terimden ayrılmaz
      rs.forEach((t, i) => fill.appendChild(i ? glue('span.eq-op', '+', t) : mkTerm(t)));
      ps.forEach((t, i) => fill.appendChild(i ? glue('span.eq-op', '+', t) : glue('span.eq-arrow', '→', t)));
      q.box.appendChild(fill);
      q.box.appendChild(h('div.legend', { html: '(k) katı · (s) sıvı · (g) gaz · (suda) sulu çözelti' }));
      if (r.assume) q.box.appendChild(h('p.s6-cn', { text: r.assume.split(/(?<=\.)\s+/)[0] }));
      const chk = h('button.btn.primary.block', { text: '✓ Denklemi kontrol et' });
      const fb = h('div');
      q.box.appendChild(chk);
      q.box.appendChild(fb);
      let saltMiss = 0; // tuz katsayısının art arda kaç kontrolde yanlış kaldığı
      chk.addEventListener('click', () => {
        let stBad = 0, saltBad = false, bos = false;
        const coefBad = []; // katsayısı düzeltilecek terimler
        const salt = this.saltTerm(r), hal = new Set(); // hal: yanlış seçilen terimlerin doğru hâlleri
        const vals = terms.map((t) => +ctl[t.key].c.value);
        // denklemin kendisi ya da tam katı: öğrencinin en az terimi değiştirerek ulaşacağı kat (seçenekler 1–4)
        const miss = (k) => terms.filter((t, i) => vals[i] !== k * t.c).length;
        const kat = [1, 2, 3, 4].filter((k) => terms.every((t) => k * t.c <= 4)).reduce((a, b) => (miss(b) < miss(a) ? b : a));
        terms.forEach((t) => {
          const k = ctl[t.key];
          const cOk = +k.c.value === kat * t.c;
          const sOk = k.st.value === t.s;
          if (!cOk) { coefBad.push(t); if (salt && t.key === salt.key) saltBad = true; }
          if (!sOk) { stBad++; if (k.st.value) hal.add(t.s); else bos = true; }
          k.el.classList.toggle('bad', !(cOk && sOk));
          k.el.classList.toggle('good', cOk && sOk);
        });
        fb.innerHTML = '';
        const ok = !coefBad.length && !stBad;
        saltMiss = saltBad ? saltMiss + 1 : 0;
        this.record(ok);
        if (ok) {
          T.Audio.success();
          fb.appendChild(h('div.feedback.ok', { html: '<b>✓ Denklem tamam</b>' + this.ionNote(r) + this.netNote(r) }));
          // geçiş düğmesi Görev 2'deki gibi kartın altında: sonuç yazısı uzasa da görünür
          chk.remove();
          terms.forEach((t) => { ctl[t.key].c.disabled = true; ctl[t.key].st.disabled = true; });
          const ft = h('div.s6-foot.s6-qfoot', null, h('div.s6-msg'));
          A.appendChild(ft);
          this.afterSuccess(ft);
          ft.lastElementChild.classList.remove('block'); ft.lastElementChild.style.marginTop = '';
          this.reveal(fb);
        } else {
          T.Audio.error();
          const msgs = [];
          if (coefBad.length) {
            const ad = coefBad.slice().sort((a, b) => (b.key === (salt || {}).key) - (a.key === (salt || {}).key)).map((t) => t.f), son = ad.pop();
            msgs.push(`<b>Atom sayısı (sol → sağ):</b> ${this.atomDiff(terms, vals)}. ` + (ad.length ? `${ad.join(', ')} ve ${son} katsayılarını gözden geçir.` : `${son} katsayısını kontrol et.`));
            // iyon–formül birimi açıklaması katsayıyı söyler: tuz ikinci kontrolde de yanlışsa eklenir
            if (saltMiss > 1) msgs.push(this.ionNote(r));
            if (!stBad) msgs.push('<span class="s6-good">✓ Fiziksel hâllerin hepsi doğru.</span>');
          } else msgs.push('<span class="s6-good">✓ Katsayıların hepsi doğru.</span>');
          // hâl ipucu yalnız yanlış seçilen terimleri sorar
          const HAL = { k: 'Tepkimeden önce kapta parça parça gördüğün madde hangi hâldedir?', s: 'Oluşan su bir çözünen değil, sıvının kendisidir. Hangi hâl simgesiyle yazılır?', g: 'Kapta kabarcık olarak gördüğün madde hangi hâldedir?', suda: 'Suda iyonlarına ayrılmış madde nasıl gösterilir?' };
          if (hal.size) msgs.push('<b>Hâl:</b> ' + Object.keys(HAL).filter((x) => hal.has(x)).map((x) => HAL[x]).join(' '));
          if (bos) msgs.push('<b>Hâl:</b> Seçilmemiş hâl simgeleri var; her terim için birini seç.');
          fb.appendChild(h('div.feedback.warn', { html: '<b>Henüz değil</b>' + msgs.map((x) => '<span class="s6-col">' + x + '</span>').join('') }));
          this.reveal(fb);
        }
      });
    },

    cleanup() {
      (this.macros || []).forEach((m) => m.dispose());
      (this.panels || []).forEach((p) => V().removePanel(p));
      if (this.builder) { this.builder.destroy(); this.builder = null; }
      this.macros = []; this.panels = [];
    },
    leave() {
      this.cleanup();
      window.removeEventListener('resize', this._place);
      if (this.tabsEl) this.tabsEl.remove();
      const head = U.$('#ws-head > div');
      if (head) head.classList.remove('s6-head');
    }
  };
  T.macroSentence = macroSentence;
  /** Gözlem tahmininin nasıl bulunduğu (özet ve rapor); eski kayıtlarda bilinmez → '' */
  T.predictNote = (rec) => {
    if (!rec || !rec.yol) return '';
    if (rec.yol === 'kendi') return '<strong>yardımsız</strong> (ilk cümlesinde)';
    if (rec.yol === 'ipucu') return `<strong>ipucuyla</strong> (${rec.yz}. cümlesinde)`;
    return rec.sc ? `<strong>seçeneklerle</strong> (yazarak ${rec.yz}, seçenekle ${rec.sc} deneme)` : `<strong>seçenekleri gördükten sonra</strong> (${rec.yz}. cümlesinde)`;
  };
  /** Gerekçenin nasıl bulunduğu (özet ve rapor); eski kayıtta yok → '' */
  T.gerNote = (rec) => (rec && rec.ger && rec.ger.ok ? (rec.ger.n > 1 ? `<strong>${rec.ger.n}. denemede</strong> doğru` : '<strong>ilk denemede</strong> doğru') : '');
  T.Stage6 = Stage6;
})(window.TUY);

/* Uzun açıklamalar: ekranda kısa cümle kalır, ayrıntı "ⓘ" ile açılır */
(() => {
  const T = window.TUY;
  T.more = (label, html, pop) => `<details class="more${pop ? ' pop' : ''}"><summary><span class="mo-a">ⓘ ${label}</span><span class="mo-b">ⓘ Gizle</span></summary><div>${html}</div></details>`;
  // açılan ayrıntı kayan kutunun altında kalmasın ('toggle' yukarı yayılmaz, yakalama evresinde dinlenir)
  document.addEventListener('toggle', (e) => {
    const d = e.target;
    if (d.open && d.matches && d.matches('details.more:not(.pop)')) d.lastElementChild.scrollIntoView({ block: 'nearest' });
  }, true);
  // kartların üstüne açılan ayrıntı, dışına tıklanınca ya da Esc ile kapanır
  const close = (keep) => document.querySelectorAll('details.more.pop[open]').forEach((d) => { if (!keep || !d.contains(keep)) d.open = false; });
  document.addEventListener('click', (e) => close(e.target));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
})();
