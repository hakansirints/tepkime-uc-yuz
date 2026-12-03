/* AŞAMA 6 — Temsil değiştir: iki gösterim verilir, eksik olan üçüncüsünü öğrenci oluşturur.
   Görev 1: makro + sembolik → tanecik modeli
   Görev 2: tanecik modeli + sembolik → makroskobik gözlem
   Görev 3: makro + tanecik modeli → denklem (katsayı + hâl) */
(function (T) {
  'use strict';
  const U = T.U, h = U.h, S = T.State, V = () => T.Viewer;

  const TASKS = [
    { key: 'micro', miss: 'mic', title: 'Görev 1', sub: 'Tanecik modelini kur', ids: ['pbno32_ki', 'agno3_ki', 'cacl2_na2co3'] },
    { key: 'macro', miss: 'mac', title: 'Görev 2', sub: 'Gözlemi tahmin et', ids: ['cuno32_naoh', 'cacl2_na2co3', 'agno3_hcl'] },
    { key: 'sym', miss: 'sym', title: 'Görev 3', sub: 'Denklemi tamamla', ids: ['na2co3_hcl', 'caco3_hcl', 'nahco3_hcl'] }
  ];
  // öğretmenin kartındaki üç kutu: "verilen · verilen · ?"
  const REPS = [{ k: 'mac', n: 'Makroskobik', d: 'deneyde görülen' }, { k: 'mic', n: 'Tanecik', d: 'model' }, { k: 'sym', n: 'Sembolik', d: 'denklem' }];
  const NM = { mac: 'Makroskobik gözlem', mic: 'Tanecik modeli', sym: 'Sembolik gösterim' };
  const ORD = ['mac', 'mic', 'sym'];
  // kutuların sırası: önce verilen iki temsil, üretilecek olan en altta
  const order = (t) => ORD.filter((k) => k !== t.miss).concat(t.miss);
  const GOAL = {
    mic: (r) => `Kaptaki gözlem ve denklem sana verildi. Kapta oluşan ${precipName(r) ? precipName(r) + ' ' : ''}katının <b>tanecik modelini</b> sen kuracaksın.`,
    mac: () => 'Tanecik modeli ve denklem sana verildi. Kapta ne gözleneceğini, yani <b>makroskobik gözlemi</b> sen yazacaksın.',
    sym: () => 'Kaptaki gözlem ve tanecik modeli sana verildi. <b>Sembolik gösterimi</b>, yani denklemin katsayılarını ve hâllerini sen tamamlayacaksın.'
  };
  const COLOR_WORDS = ['sarı', 'beyaz', 'mavi', 'turkuaz', 'yeşil', 'krem', 'kahve', 'turuncu', 'siyah', 'kırmızı', 'gri', 'mor', 'pembe'];
  const PRECIP_COLOR = { pbno32_ki: 'parlak sarı', agno3_hcl: 'beyaz', cuno32_naoh: 'mavi', cacl2_na2co3: 'beyaz', agno3_ki: 'açık sarı', cuno32_na2co3: 'mavi-yeşil' };

  const precipName = (r) => r.precipName || PRECIP_COLOR[r.id];
  function macroSentence(r) {
    const o = r.obs;
    if (o.type === 'precipitate') return `Karışımda ${precipName(r) || 'renkli'} bir katı (çökelti) oluşur ve yavaş yavaş kabın dibine çöker.`;
    if (o.type === 'gas') return r.fixed.solid ? 'Katı parçaların yüzeyinden gaz kabarcıkları çıkar, katı zamanla küçülür.' : 'Karışımda gaz kabarcıkları oluşur.';
    if (o.type === 'smoke') return 'Kabın ağzında beyaz bir duman oluşur, karışım ısınır.';
    return 'Karışım berrak kalır; termometre sıcaklığın arttığını gösterir.';
  }

  // verilen bir temsili incelerken öğrenciye neye bakacağını söyleyen soru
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
      // öğreticide yalnızca öğreticiye ayrılmış tepkimeler kullanılır (gerçek görevlerin cevabı verilmez)
      this.rx = T.Tutorial && T.Tutorial.active
        ? T.TUTORIAL.tasks6.map((id) => T.REACTIONS[id])
        : TASKS.map((t) => T.pickOther(t.ids, main));
      this.tabsEl = h('div.task-tabs.s6-tabs', { role: 'group', 'aria-label': 'Görevler' });
      this.area = h('div', { style: { flex: '1', minHeight: '0', display: 'flex', flexDirection: 'column', gap: '10px' } });
      body.appendChild(this.area);
      // görev düğmeleri masaüstünde aşama başlığının sağında, telefonda gövdenin başında
      this._place = () => { this.placeTabs(); setTimeout(() => this.placeTabs(), 150); };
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
    /* C tasarımı: öğretmenin üç kutusu solda sıralı. Verilen iki temsil üstte, üretilecek "?" en altta.
       Öğrenci kutuları sırayla inceler; ikisini incelemeden "?" kutusu açılmaz. Her görev bir görev kartıyla başlar. */
    show(i) {
      this.idx = i;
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
      const go = h('button.btn.primary.s6-go.pulse', { type: 'button', text: 'Göreve başla →' });
      go.addEventListener('click', () => this.start());
      const hs = [`<b>${NM[g[0]]}</b> kutusunu incele`, `<b>${NM[g[1]]}</b> kutusunu incele`, `En alttaki <b>“?”</b> kutusunda ${NM[t.miss].toLocaleLowerCase('tr')} üret`];
      const tri = h('div.s6-tri3', { 'aria-hidden': 'true' });
      g.forEach((k, i) => {
        if (i) tri.appendChild(h('b', { text: '↓' }));
        tri.appendChild(h('div.s6-tb.' + k + (k === t.miss ? '.q' : ''), null, h('strong', { text: k === t.miss ? '?' : 'Verildi' }), h('span', { text: NM[k] })));
      });
      return h('div.s6-intro', null,
        h('div.s6-ib', null,
          h('span.s6-kick', { text: `Görev ${this.idx + 1} / ${TASKS.length} · ${r.name}` }),
          h('h3', { text: t.sub }),
          h('p.s6-goal', { html: GOAL[t.miss](r) }),
          h('ol.s6-hs', null, ...hs.map((x, i) => h('li', null, h('i', { text: String(i + 1) }), h('span', { html: x })))),
          go),
        tri);
    },
    isDone() { const rec = S.data.tasks6[TASKS[this.idx].key]; return !!(rec && rec.ok && rec.id === this.r.id); },
    /** Öğretmenin üç kutusu: dokununca açılır; "?" iki verilen incelenmeden kilitli */
    renderLadder() {
      if (!this.ladEl) return;
      const t = TASKS[this.idx], done = this.isDone(), g = order(t), both = this.seen[g[0]] && this.seen[g[1]];
      const E = (cls, long, short) => h('em' + cls, null, h('span.dl', { text: long }), h('span.ml', { text: short }));
      this.ladEl.innerHTML = '';
      g.forEach((k, i) => {
        const q = k === t.miss, dis = q && !both && !done;
        let em;
        if (q) em = done ? E('.ok', '✓ Sen ürettin', '✓ Üretildi') : dis ? E('', '🔒 Önce üstteki iki kutuyu incele', '🔒 Kilitli') : E('', 'Şimdi sen üret', 'Şimdi üret');
        else em = this.seen[k] ? E('.ok', '✓ İncelendi', '✓ İncelendi') : E('', 'İncele', 'İncele');
        if (i) this.ladEl.appendChild(h('b', { text: '↓', 'aria-hidden': 'true' }));
        const b = h('button.s6-box.' + k + (q ? '.q' : '') + (q && done ? '.made' : '') + (this.open === k ? '.on' : ''), { type: 'button', disabled: dis, 'aria-current': this.open === k ? 'true' : null },
          q ? h('strong', { text: done ? '✓' : '?' }) : h('span.no', { text: (i + 1) + '. VERİLEN' }), h('b', { text: NM[k] }), em);
        b.addEventListener('click', () => { if (this.open !== k) this.nav(k); });
        this.ladEl.appendChild(b);
      });
    },
    /** Verilen bir temsilin sütunu */
    givenCol(k, r) {
      if (k === 'mac') { const m = this.colMacro(r, 'after', true); return { col: m.col, mount: m.mount }; }
      if (k === 'mic') return this.colMicro(r);
      const s = this.colSym(r);
      return { col: s.col, mount: () => {} };
    },
    /** Verilen bir kutu açık: temsil büyük, üstte odak sorusu, altta "İnceledim" */
    viewGiven(t, r, k) {
      const M = this.mainEl, g = order(t), i = g.indexOf(k), done = this.isDone();
      const c = this.givenCol(k, r);
      M.appendChild(h('div.s6-giv.one', null, c.col));
      c.mount();
      // verilen kartın etrafında mavi vurgu çerçevesi yok (kullanıcı isteği)
      this.taskBar(null, `${i + 1}. verilen · ${NM[k]}: ${focus(t, k)}`,
        k === 'mac' ? '<b>Önce / Sonra</b> düğmeleriyle kabın iki hâline bak. Bitince alttaki düğmeye bas.' : 'İnceleyince alttaki düğmeye bas.');
      const oth = g.find((x) => x !== k && x !== t.miss && !this.seen[x]);
      const btn = h('button.btn.primary.pulse', { type: 'button', text: oth ? `İnceledim · sıradaki: ${NM[oth]} →` : done ? 'Ürettiğine dön →' : 'İnceledim · “?” kutusuna geç →' });
      btn.addEventListener('click', () => this.markSeen(k));
      M.appendChild(h('div.s6-foot', null, h('div.s6-msg'), btn));
    },
    /** Görev bitmişse "?" kutusunda öğrencinin ürettiği temsil */
    viewMade(t, r) {
      const M = this.mainEl, c = this.givenCol(t.miss, r);
      c.col.classList.add('s6-made');
      c.col.querySelector('.rep-h').appendChild(h('span.s6-tapl.ok', { text: '✓ Sen ürettin' }));
      M.appendChild(h('div.s6-giv.one', null, c.col));
      c.mount();
      M.appendChild(h('div.s6-foot', null, h('div.s6-msg.ok', { html: this.note(t, r) }), this.nextBtn(false)));
      const all = this.allDone();
      this.setAsk('Üç temsil aynı olayı anlatıyor', all ? '<b>Son aşama: Bozuk modeli onar</b> düğmesiyle devam et.' : 'Soldaki kutulara dokunarak üçünü yeniden inceleyebilirsin.', 'ok');
    },
    allDone() { return TASKS.every((x) => S.data.tasks6[x.key] && S.data.tasks6[x.key].ok); },
    note(t, r) {
      const crys = Object.keys(r.after).find((sid) => T.SPECIES[sid].kind === 'crystal'), pn = precipName(r);
      return t.miss === 'mic' ? (crys ? `${T.speciesLabel(crys)} kristali, kapta gördüğün ${pn ? pn + ' ' : ''}katıdır; denklemde (k) ile yazılır. Çözeltide kalan iyonlar değişmez.` : 'Modeldeki tanecikler, kapta gördüklerini ve denklemi tanecik düzeyinde anlatır.')
        : t.miss === 'mac' ? (crys ? `Modeldeki kristal ve denklemdeki (k) sembolü, kapta ${pn ? pn + ' ' : ''}bir katı olarak görünür.` : macroSentence(r))
          : 'Katsayılar modeldeki tanecik sayılarıyla, hâl sembolleri kapta gördüklerinle eşleşir.';
    },
    /** Sıradaki göreve / son aşamaya geçiş düğmesi */
    nextBtn(block) {
      let b;
      if (this.allDone()) {
        T.App.complete(6);
        b = h('button.btn.success.pulse' + (block ? '.block' : ''), { type: 'button', text: 'Son aşama: Bozuk modeli onar →' });
        b.addEventListener('click', () => T.App.go(7));
      } else {
        const nx = TASKS.findIndex((x) => !(S.data.tasks6[x.key] && S.data.tasks6[x.key].ok));
        b = h('button.btn.primary.pulse' + (block ? '.block' : ''), { type: 'button', text: 'Sıradaki göreve geç →' });
        b.addEventListener('click', () => this.show(nx));
      }
      if (block) b.style.marginTop = '6px';
      return b;
    },
    renderStrip() { this.renderLadder(); },
    record(ok) {
      const t = TASKS[this.idx];
      const rec = S.data.tasks6[t.key] || { id: this.r.id, tries: 0, ok: false };
      rec.id = this.r.id; rec.tries = (rec.tries || 0) + 1;
      if (ok) rec.ok = true;
      S.data.tasks6[t.key] = rec;
      S.save();
      this.renderTabs();
      this.renderStrip();
      return rec;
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
      this.setAsk('Doğru! ' + NM[TASKS[this.idx].miss] + ' tamam', all ? '<b>Son aşama: Bozuk modeli onar</b> düğmesiyle devam et.' : '<b>Sıradaki göreve geç</b> düğmesiyle devam et.', 'ok');
      this.renderLadder();
      fbEl.appendChild(this.nextBtn(true));
    },

    /* ---------- ortak sütunlar ---------- */
    colMacro(r, state, withToggle, noSentence) {
      const el = h('div.mpanel', null, h('div.pempty', { text: '' }));
      // 5. aşamadaki gibi sade başlık: kartın sol üstünde renkli noktalı küçük etiket, Önce/Sonra sağ üstte
      const col = h('div.rep-col.s6l', null, h('div.rep-h.macro', null, h('b', { text: 'Makroskobik' })));
      let tg = null;
      if (withToggle) {
        tg = h('div.target-switch.s5-ms', null,
          h('button.btn.sm.ghost', { 'data-s': 'before', text: 'Önce' }),
          h('button.btn.sm.ghost.on', { 'data-s': 'after', text: 'Sonra' }));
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
    colMicro(r) {
      const el = h('div.mpanel.aq', null, h('div.pempty', { text: '' }));
      const col = h('div.rep-col.s6l', null, h('div.rep-h.micro', null, h('b', { text: 'Tanecik' })), el);
      return {
        col,
        mount: () => { const p = V().addPanel(el, { fitPad: 1.08 }); T.microPair(p, r.before, r.after); this.panels.push(p); }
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

    /* ---------- Görev 1: tanecik modeli eksik ---------- */
    taskMicro(r) {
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
      this.taskBar(this.builder.regEl.after, crys ? 'Yeni oluşan katıyı iyonlardan kur' : 'Tepkime sonrasındaki tanecikleri yerleştir',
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
        crysNote.innerHTML = u >= 1 ? `İyonlar hazır: <b>⬚ Kristal yap</b> ile ${lbl} katısına dönüştür.`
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
        U.toast(`İyonlar ${u > 1 ? u + ' × ' : ''}${lbl} kristaline dönüştü.`, 1800);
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
          if (rec.tries >= 3) extra = '<br><span class="small">İpucu: Denklemde <b>(k)</b> ile gösterilen madde kristal olarak, <b>(suda)</b> ile gösterilenler ayrı iyonlar olarak yer alır.</span>';
          fb.appendChild(h('div.feedback.' + res.fb.kind, { html: '<b>' + res.fb.title + '</b>' + res.fb.text + extra }));
        }
      });
    },

    /* ---------- Görev 2: makroskobik eksik ----------
       Öğrenci gözlemi kendi cümlesiyle yazar (üretim). Ölçütler: Ne oluşur? · Rengi? (çökeltide) · Nerede? (isteğe bağlı).
       İki denemeden sonra "Seçeneklerden seç" açılır; kimse takılı kalmaz. */
    predictCheck(text, r) {
      const ev = r.evidence || { need: [], wrong: [] }, type = r.obs.type;
      const pos = (spec) => spec.split('|').some((g) => T.Eval.mention(text, g) === 'pos');
      const norm = U.normTR(text);
      const wrongSaid = (ev.wrong || []).filter((g) => pos(g) && !(g === 'GAS' && type === 'gas'));
      // "katı bir madde oluşur" gibi serbest ifadeler de çökelti sayılır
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
      res.pass = res.words >= 3 && res.kind === 'y' && (res.color === null || res.color === 'y');
      return res;
    },
    taskMacro(r) {
      const A = this.mainEl;
      const q = this.qCol('Makroskobik gözlem', 'Kapta ne görürsün?');
      const mi = this.colMicro(r), s = this.colSym(r);
      // verilen iki temsil solda, üretilecek olan en sonda
      const grid = h('div.grid-tasks', null, mi.col, s.col, q.col);
      A.appendChild(grid);
      mi.mount();
      const type = r.obs.type, correct = macroSentence(r);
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
      const success = (msg) => {
        T.Audio.success();
        fb.innerHTML = '';
        fb.appendChild(h('div.feedback.ok', { html: '<b>✓ Doğru tahmin</b>' + msg + ' İşte deneyin sonucu:' }));
        showResult();
        this.afterSuccess(fb);
      };
      // daha önce doğru yapıldıysa sonucu göster
      if (rec0 && rec0.ok && rec0.id === r.id) {
        this.taskBar(q.box, 'Gözlem tahmini tamam', `Tahminin doğruydu.`);
        fb.appendChild(h('div.feedback.ok', { html: '<b>✓ Doğru tahmin</b>' + correct }));
        showResult();
        this.afterSuccess(fb);
        return;
      }
      this.taskBar(q.box, 'Kapta ne gözlenir? Kendi cümlenle yaz',
        `Tanecik modeli ve denklem verildi. Bu iki çözelti karışınca kapta ne görürsün? Yaz ve <b>Tahminimi kontrol et</b>.`);
      q.box.innerHTML = '';
      q.box.classList.add('s6-pred');
      const ta = h('textarea.s6-ta', { rows: 3, placeholder: 'Bu iki çözelti karışınca kapta ne görürsün? Kendi cümlenle yaz…', 'aria-label': 'Gözlem tahminin' });
      if (rec0 && rec0.id === r.id && rec0.text) ta.value = rec0.text;
      ta.addEventListener('input', () => {
        const rc = S.data.tasks6.macro && S.data.tasks6.macro.id === r.id ? S.data.tasks6.macro : { id: r.id, tries: 0, ok: false };
        rc.text = ta.value; S.data.tasks6.macro = rc; S.save();
      });
      const crit = h('div.s6-crit');
      const chips = [{ k: 'kind', t: 'Ne oluşur?' }];
      if (type === 'precipitate' && precipName(r)) chips.push({ k: 'color', t: 'Rengi?' });
      if (type === 'precipitate') chips.push({ k: 'where', t: 'Nerede?', opt: true });
      const renderCrit = (res) => {
        crit.innerHTML = '';
        chips.forEach((c) => {
          const v = res ? res[c.k] : null;
          const cls = v === 'y' ? '.y' : (v === 'n' || v === 'x') && !c.opt ? '.n' : c.opt ? '.opt' : '';
          const txt = v === 'y' ? '✓ ' + (c.k === 'kind' ? 'Ne oluşur' : c.k === 'color' ? 'Rengi' : 'Nerede') : v === 'x' ? '✗ Rengi' : c.t + (c.opt ? ' (isteğe bağlı)' : '');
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
        ta, crit, fb, optWrap, h('div.s6-row', null, chk, alt));
      const KIND_HINT = {
        precipitate: 'Tanecik modelinde tepkime sonrası bir kristal var. Denklemde <b>(k)</b> ile yazılan madde kapta nasıl görünür?',
        gas: 'Tepkime sonrası modelde bir gaz molekülü var. Denklemde <b>(g)</b> ile yazılan madde kapta nasıl görünür?',
        heat: 'Denklemde ne katı ne gaz var. Gözle görülmeyen bir değişimi hangi ölçüm aracı gösterir?',
        smoke: 'Denklemde katı hâlde oluşan madde kabın ağzında nasıl görünür?'
      };
      chk.addEventListener('click', () => {
        const res = this.predictCheck(ta.value, r);
        fb.innerHTML = '';
        if (res.words < 3) {
          fb.appendChild(h('div.feedback.warn', { html: '<b>Biraz daha ayrıntı</b>Tahminini tam bir cümleyle yaz: Karışınca kapta ne oluşur?' }));
          return;
        }
        renderCrit(res);
        const rec = this.record(res.pass);
        rec.text = ta.value; S.save();
        if (res.pass) { success(res.where === 'y' ? 'Ne oluştuğunu, rengini ve nereye çöktüğünü doğru yazdın.' : 'Modelde ve denklemde gördüğünü kapta gözlenecek değişime çevirdin.'); return; }
        T.Audio.error();
        const msg = res.kind !== 'y' ? (KIND_HINT[type] || 'Modelde tepkime öncesi ve sonrası aynı mı? Yeni bir tür oluşuyor mu?')
          : res.color === 'x' ? 'Katı oluştuğu doğru ama renk tutmuyor. Kristali oluşturan iyonlara bak: bu iyonu içeren katılar laboratuvarda hangi renkte görünür?'
            : 'Katı oluştuğu doğru. Peki rengi ne? Tanecik modelinde kristali oluşturan iyonlara bak.';
        fb.appendChild(h('div.feedback.warn', { html: '<b>Tekrar düşün</b>' + msg }));
        if (rec.tries >= 2) alt.hidden = false;
      });
      // yedek: seçenekler (2 denemeden sonra)
      const opts = [correct, 'Karışımda gaz kabarcıkları oluşur.', 'Karışım berrak kalır; termometre sıcaklığın arttığını gösterir.', 'Hiçbir değişim olmaz; çözeltiler yalnızca birbirine karışır.'];
      if (type === 'precipitate') opts.splice(1, 0, `Karışımda ${precipName(r) === 'beyaz' ? 'sarı' : 'beyaz'} bir katı oluşur ve dibe çöker.`);
      T.shuffleSeed(opts, r.no + 11).forEach((txt) => {
        const b = h('button.opt', { text: txt });
        b.addEventListener('click', () => {
          optWrap.querySelectorAll('.opt').forEach((x) => x.classList.remove('wrong'));
          const ok = txt === correct;
          this.record(ok);
          if (ok) { success('Modelde ve denklemde <b>(k)</b> ile gösterilen kristal, kapta gözle görülen katıdır.'); return; }
          b.classList.add('wrong'); T.Audio.error();
        });
        optWrap.appendChild(b);
      });
      alt.addEventListener('click', () => { optWrap.hidden = false; alt.hidden = true; ta.hidden = true; crit.hidden = true; chk.hidden = true; fb.innerHTML = ''; });
      if (rec0 && rec0.id === r.id && rec0.tries >= 2) alt.hidden = false;
    },

    /* ---------- Görev 3: sembolik eksik ---------- */
    taskSym(r) {
      const A = this.mainEl;
      const m = this.colMacro(r, 'after', true), mi = this.colMicro(r);
      const q = this.qCol('Sembolik gösterim', 'Katsayı ve hâl seç');
      this.taskBar(q.box, 'Denklemdeki katsayıları ve fiziksel hâlleri seç',
        `Deneyin sonucu ve tanecik modeli verildi. Katsayıları tanecik modelindeki sayılardan bulabilirsin.`);
      A.appendChild(h('div.grid-tasks', null, m.col, mi.col, q.col));
      m.mount(); mi.mount();
      q.box.innerHTML = '';
      q.box.style.justifyContent = 'flex-start';
      q.box.appendChild(h('div.rep-h.sym.s6q', null, h('b', { text: 'Sembolik' })));
      const fill = h('div.eq-fill');
      const terms = T.eqTerms(r).filter((t) => !t.cat);
      const ctl = {};
      const mkTerm = (t) => {
        const c = h('select.coef', null, ...[1, 2, 3, 4].map((n) => h('option', { value: String(n), text: String(n) })));
        const st = h('select.state', null, h('option', { value: '', text: '(?)' }), ...['k', 's', 'g', 'suda'].map((x) => h('option', { value: x, text: '(' + x + ')' })));
        const el = h('span.term', null, c, h('span', { text: t.f }), st);
        ctl[t.key] = { c, st, el, t };
        c.addEventListener('change', () => el.classList.remove('bad', 'good'));
        st.addEventListener('change', () => el.classList.remove('bad', 'good'));
        return el;
      };
      const rs = terms.filter((t) => t.side === 'r'), ps = terms.filter((t) => t.side === 'p');
      rs.forEach((t, i) => { if (i) fill.appendChild(h('span.eq-op', { text: '+' })); fill.appendChild(mkTerm(t)); });
      fill.appendChild(h('span.eq-arrow', { text: '→' }));
      ps.forEach((t, i) => { if (i) fill.appendChild(h('span.eq-op', { text: '+' })); fill.appendChild(mkTerm(t)); });
      q.box.appendChild(fill);
      q.box.appendChild(h('div.legend', { html: '(k) katı · (s) sıvı · (g) gaz · (suda) sulu çözelti' }));
      const chk = h('button.btn.primary.block', { text: '✓ Denklemi kontrol et' });
      const fb = h('div');
      q.box.appendChild(chk);
      q.box.appendChild(fb);
      chk.addEventListener('click', () => {
        let coefBad = 0, stBad = 0;
        const gcd = (a, b) => (b ? gcd(b, a % b) : a);
        const vals = terms.map((t) => +ctl[t.key].c.value);
        const g = vals.reduce((a, b) => gcd(a, b));
        terms.forEach((t) => {
          const k = ctl[t.key];
          const cOk = +k.c.value / g === t.c;
          const sOk = k.st.value === t.s;
          if (!cOk) coefBad++;
          if (!sOk) stBad++;
          k.el.classList.toggle('bad', !(cOk && sOk));
          k.el.classList.toggle('good', cOk && sOk);
        });
        fb.innerHTML = '';
        const ok = !coefBad && !stBad;
        this.record(ok);
        if (ok) {
          T.Audio.success();
          fb.appendChild(h('div.feedback.ok', { html: '<b>✓ Denklem tamam</b>Gözlemi ve tanecik modelini sembolik gösterime çevirdin. Katsayılar atomların korunduğunu, hâl sembolleri ise kapta ne gördüğünü anlatır.' }));
          this.afterSuccess(fb);
        } else {
          T.Audio.error();
          const msgs = [];
          if (coefBad) msgs.push('Kırmızı çerçeveli terimlerden bazılarının <b>katsayısını</b> tanecik modelindeki sayılarla karşılaştır. Örneğin bir taraftaki klor atomlarını say, öbür taraftakiyle eşit mi?');
          if (stBad) msgs.push('Bazı <b>fiziksel hâl</b> seçimlerini yeniden düşün: Kapta kabarcık olarak gördüğün madde hangi hâldedir? Suda iyonlarına ayrılmış madde nasıl gösterilir?');
          fb.appendChild(h('div.feedback.warn', { html: '<b>Henüz değil</b>' + msgs.join('<br>') }));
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
  T.Stage6 = Stage6;
})(window.TUY);
