/* AŞAMA 7 — Hatalı modeli geliştir: başka bir öğrencinin hatalı modeli verilir. Hata türleri baştan söylenmez.
   Tek ekran: öğrenci önce şüphelendiği taneciklere dokunur, modeli çalıştırıp beş ölçütle sınar,
   onarır ve öğretmenin açık uçlu sorusuyla düzeltmesini gerekçelendirir (model eleştirme). */
(function (T) {
  'use strict';
  const U = T.U, h = U.h, S = T.State;

  /* Kanıt türleri: tamamlanan tepkimelerden "kanıt koleksiyonu" oluşur */
  const EV = {
    GAS: { ic: '💨', t: 'Gaz' }, PRECIP: { ic: '🧊', t: 'Çökelek' }, HEAT: { ic: '🔥', t: 'Isınma' },
    SMOKE: { ic: '🌫', t: 'Duman' }, COLOR: { ic: '🎨', t: 'Renk değişimi' }
  };
  function evidenceOf(r) {
    const o = r.obs || {}, out = [];
    if (o.type === 'gas') out.push('GAS');
    if (o.type === 'precipitate') out.push('PRECIP');
    if (o.type === 'smoke') out.push('SMOKE');
    if (o.type === 'heat' || (o.temp || 0) >= 27) out.push('HEAT');
    const pc = o.precip && o.precip.color;   // renkli çökelek de bir renk değişimidir
    const tinted = pc != null && Math.min(pc >> 16 & 255, pc >> 8 & 255, pc & 255) < 0xc0;
    if (o.tint || tinted) out.push('COLOR');
    return out;
  }
  /* Gözlenen göstergeyi denklemdeki hâl simgesine bağlayan kısa not */
  function stateLink(r) {
    const ty = r.obs.type, s = ty === 'gas' ? 'g' : 'k', p = r.eq.p.find((t) => t.s === s);
    if (ty === 'heat') return 'Isınma denklemde yazmaz; enerji değişimidir';
    if (!p) return 'Denklem';
    if (r.simple) return '<b>(k)</b>: katı hâl; gözlenen çökelek bu modelde ' + p.f + '(k) ile gösterilir. ' + r.simple;
    return '<b>(' + s + ')</b>: ' + (s === 'g' ? 'gaz hâli' : 'katı hâl') + '; bu deneyde gözlenen ' + (ty === 'gas' ? 'kabarcıklar' : ty === 'smoke' ? 'beyaz duman' : 'çökelek') + ' ' + p.f + '(' + s + ') oluşumuyla ilişkilidir.';
  }

  /* Model geçmişi: ilk modelim → geçmeyen ölçütler → son modelim (T.State.logModel kaydeder) */
  const critNames = (keys) => T.Eval.CRITERIA.filter((c) => keys.includes(c.key)).map((c) => c.short.toLocaleLowerCase('tr-TR')).join(', ');
  const modelText = (m) => ['before', 'after'].map((k) => Object.keys(m[k] || {}).filter((id) => m[k][id] > 0).map((id) => (m[k][id] > 1 ? m[k][id] + ' ' : '') + T.speciesLabel(id)).join(' + ') || '—').join(' → ');
  function modelHistory() {
    const m = T.State.data.models[T.State.data.reaction];
    if (!m) return '';
    if (!m.fail.length) return '<b>✓ İlk modelim</b> bütün ölçütlerden geçti.';
    return '<b>İlk modelim:</b> ' + modelText(m.first) + '<br><b>✗ Geçmeyen:</b> ' + critNames(m.fail) + '<br><b>' + (T.State.modelState() === 'ok' ? '✓ ' : '') + 'Son modelim:</b> ' + modelText(T.State.data.model);
  }
  /* Öğrencinin başka tepkimelerdeki sınamaları: [ilk sınamada geçti mi, metin] */
  function otherTests() {
    const d = T.State.data;
    return T.REACTION_LIST.filter((x) => x.id !== d.reaction && d.models[x.id]).map((x) => {
      const m = d.models[x.id], no = String(x.no).padStart(2, '0');
      return [m.pass === 1, no + (m.pass === 1 ? ' ✓ ilk sınamada geçti' : ' ✗ ' + critNames(m.fail) + (m.pass ? '; ' + m.pass + '. sınamada geçti' : '; henüz geçmedi'))];
    });
  }
  const LOG_HEAD = ['İlk modelimdeki düşünce', 'Yeni tepkimedeki gözlem / kanıt', 'Modelimde neyi değiştirdim?'];
  const LOG_SAMPLE = [
    ['Suda HCl molekülü seçmiştim.', '4. aşamada iyon ve iyon örgüsü gösterimi ile tanecik türleri ölçütlerinden geçmedi.', 'H⁺ ve Cl⁻ olarak gösterdim; çözünen kuvvetli elektrolitleri ayrı iyonlarıyla temsil ettim.'],
    ['Her tepkimede yeni molekül oluşur sanıyordum.', 'PbI₂ ve CaCO₃ örneklerinde katı çökelek oluştu.', 'İyonik katıları örgüyle, seyirci iyonları ayrı gösterdim.'],
    ['Atom sayısını toplam olarak karşılaştırıyordum.', '7. aşamada Cl 2 → 1, yük −1 → 0.', 'Her atom türünü ve toplam yükü ayrı kontrol ettim.']
  ];
  const V = () => T.Viewer;
  /* Öğretmenin açık uçlu sorusu (29.12.2026 raporu, CaCl₂ + Na₂CO₃ modeli için sözcüğü sözcüğüne); gözlem, hatalı modelin tepkimesine göre değişir */
  const IDEA_KEYS = ['tür', 'sayı', 'korun', 'yük', 'iyon', 'gözlem'];
  const IDEAS_ORDER = (ev) => ev.hits.concat(ev.missing).sort((a, b) => IDEA_KEYS.indexOf(a.key) - IDEA_KEYS.indexOf(b.key));
  const question = (B) => `Modelde yaptığın düzeltmeleri atom türü ve sayısının korunması, toplam yük, ${B.konu || 'çözeltideki iyonlar'} ve ${B.goz} gözlemiyle ilişkilendirerek açıkla.`;
  const SIDES = ['before', 'after'];
  const clone = (m) => ({ before: Object.assign({}, m.before), after: Object.assign({}, m.after) });
  const rep = (o) => Object.keys(o).filter((s) => o[s] > 0).flatMap((sid) => Array(o[sid]).fill(sid));
  const show = (el, on) => { el.style.display = on ? '' : 'none'; };
  /* Modeldeki katı simgeleri için formül birimi açıklaması (hangisinin yanlış olduğunu söylemez) */
  function unitNote(m) {
    const ids = [...new Set(SIDES.flatMap((sd) => Object.keys(m[sd]).filter((s) => m[sd][s] > 0 && T.SPECIES[s].kind === 'crystal')))];
    if (!ids.length) return '';
    return 'Katı simgesi <b>bir formül birimi oranını</b> gösterir. ' + T.more('Örnek', ids.map((id) => {
      const n = {};
      T.SPECIES[id].comps.forEach(([s]) => { n[s] = (n[s] || 0) + 1; });
      return '<span class="u1"><b>' + T.speciesLabel(id) + '</b> = ' + Object.keys(n).map((s) => n[s] + ' ' + T.speciesLabel(s)).join(' + ') + '</span>';
    }).join(' · ') + '.<span class="u2"> Soluk iyonlar örgünün devamıdır, sayılmaz.</span>', true);
  }

  // deneyde gözlenen: makroskobik pencerenin altındaki açıklama
  function macroSentence(r) {
    const o = r.obs;
    if (o.type === 'precipitate') return 'Karışımda bir katı (çökelek) oluşur.';
    if (o.type === 'gas') return r.fixed.solid ? 'Katı parçaların yüzeyinden gaz kabarcıkları çıkar, katı zamanla küçülür.' : 'Karışımda gaz kabarcıkları oluşur.';
    if (o.type === 'smoke') return 'Kabın ağzında beyaz bir duman oluşur, karışım ısınır.';
    return 'Karışım berrak kalır; termometre sıcaklığın arttığını gösterir.';
  }
  const EYE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';

  const MODEL_CHANGED = 'Model, doğrulandıktan sonra değiştirildi; son hâli henüz doğrulanmadı.';
  const Stage7 = {
    enter(body) {
      this.body = body;
      const main = S.data.reaction;
      this.broken = T.BROKEN[T.BROKEN_FOR[main]] || (main === 'caco3_hcl' ? T.BROKEN.cacl2_na2co3 : T.BROKEN.caco3_hcl);
      this.r = T.REACTIONS[this.broken.reaction];
      // kayıtlı ilerleme başka bir bozuk modele aitse (eski sürüm) baştan başla
      const old = S.data.s7;
      if (old && old.model && !(old.fixed && old.justified)) {
        const was = old.broken || (main === 'caco3_hcl' ? 'cacl2_na2co3' : 'caco3_hcl');
        if (was !== this.broken.reaction) delete S.data.s7;
      }
      const st = S.data.s7 || {};
      if (st.fixed && st.justified) this.showSummary();
      else if (st.fixed) this.showJustify();
      else this.showFix();
    },

    /* Arkadaşın modelindeki sorunlu tanecikler: doğru tepkimede olmayan ya da sayısı tutmayan türler */
    errKeys() {
      const B = this.broken, r = this.r, out = new Set();
      SIDES.forEach((sd) => Object.keys(B[sd]).forEach((sid) => { if (r[sd][sid] !== B[sd][sid]) out.add(sd + ':' + sid); }));
      return out;
    },
    thumb(sid, cls, tag, attrs) {
      return h((tag || 'span') + '.s7i' + (T.SPECIES[sid].kind === 'crystal' ? '.cr' : '') + (cls || ''), attrs || null,
        h('img', { alt: '', src: V().thumb(sid) }), h('span.tg', { text: T.speciesLabel(sid) }));
    },
    /* Kartlara sığmayan tanecikleri kademeli küçült */
    fitWatch(wrap) {
      const over = () => [...wrap.querySelectorAll('.s7-ions')].some((g) => g.scrollHeight > g.clientHeight + 1 || g.scrollWidth > g.clientWidth + 1);
      const fit = () => {
        if (!wrap.isConnected) { ro.disconnect(); return; }
        const L = wrap.querySelector('.s7-left'), y = L ? L.scrollTop : 0;
        wrap.classList.remove('sm', 'xs', 'dar');
        if (over()) { wrap.classList.add('sm'); if (over()) { wrap.classList.remove('sm'); wrap.classList.add('xs'); } }
        // kısa dik telefon: en küçük boyda da sığmıyorsa kartlar ezilmez, sol alan kayar (style.css, .s7.dar)
        if (wrap.classList.contains('xs') && over()) { wrap.classList.add('dar'); if (L) L.scrollTop = y; }
      };
      const ro = new ResizeObserver(fit);
      ro.observe(wrap);
      return fit;
    },

    /* Makroskobik görünüm: arkadaşının modellediği deneyi açan dikkat çekici düğme ve sol alanı kaplayan 3B pencere */
    macroBtn() {
      const st = S.data.s7 || {};
      const b = h('button.s7-mac' + (st.macSeen ? '' : '.pulse'), { type: 'button', title: 'Deneyi makroskobik görünümde izle' });
      b.innerHTML = '<span class="ic">' + EYE + '</span><span class="tx"><b>Deneyi izle</b><small>Makroskobik görünüm</small></span>';
      b.addEventListener('click', () => this.openMacro(b));
      return b;
    },
    openMacro(btn) {
      const host = this.leftEl;
      if (!host || !host.isConnected) return;
      this.closeMacro();
      const st = S.data.s7 = S.data.s7 || {};
      if (!st.macSeen) { st.macSeen = true; S.save(); }
      host.parentNode.querySelectorAll('.s7-mac.pulse').forEach((x) => x.classList.remove('pulse'));
      const r = this.r;
      const el = h('div.mpanel.s7-mp', null, h('div.pempty', { text: '' }));
      const tg = h('div.target-switch.s7-ms', null,
        h('button.btn.sm.ghost', { type: 'button', 'data-s': 'before', text: 'Tepkime öncesi' }),
        h('button.btn.sm.ghost.on', { type: 'button', 'data-s': 'after', text: 'Tepkime sonrası' }));
      const close = h('button.btn.sm', { type: 'button', text: 'Kapat' });
      const ttl = h('b');
      ttl.innerHTML = '<span class="ic">' + EYE + '</span><span>Makroskobik görünüm</span>';
      const ov = h('div.s7-mov', { role: 'dialog', 'aria-label': 'Deneyin makroskobik görünümü' },
        h('div.s7-mh', null, ttl, tg, close), el, h('div.s7-mcap', { text: macroSentence(r) }));
      host.scrollTop = 0;
      host.appendChild(ov);
      const p = V().addPanel(el, { near: 0.005, minDist: 0.1, labelRoom: 0, fitPad: 1.05 });
      const mv = new T.MacroView(p, r, 'after');
      this.panels.push(p);
      tg.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => {
        mv.setState(b.dataset.s);
        tg.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b));
      }));
      const onKey = (e) => { if (e.key === 'Escape') this.closeMacro(); };
      document.addEventListener('keydown', onKey);
      this.mac = { ov, p, mv, onKey, btn };
      close.addEventListener('click', () => this.closeMacro());
      close.focus({ preventScroll: true });
    },
    closeMacro() {
      const m = this.mac;
      if (!m) return;
      this.mac = null;
      document.removeEventListener('keydown', m.onKey);
      try { m.mv.dispose(); } catch (e) { /* panel zaten kaldırılmış olabilir */ }
      V().removePanel(m.p);
      this.panels = (this.panels || []).filter((x) => x !== m.p);
      m.ov.remove();
      if (m.btn && m.btn.isConnected) m.btn.focus({ preventScroll: true });
    },

    /* ---------- 1–2: İncele (şüphelen → çalıştır) ve Onar ---------- */
    showFix() {
      this.cleanup();
      const body = this.body, r = this.r, B = this.broken, ERR = this.errKeys();
      T.App.reactionChip(r, 'Arkadaşının modelindeki tepkime');
      body.innerHTML = '';
      const st = S.data.s7 = S.data.s7 || {};
      if (!st.model) { st.model = clone(B); st.broken = B.reaction; }
      if (!st.phase) st.phase = 'inspect';
      if (!Array.isArray(st.sus)) st.sus = [];
      const model = st.model;
      this.runs = st.runs || 0;
      this.sel = this.sel || 'before';
      this.busy = false;
      // incelemede çalıştırılmış model değişmediği için ölçütler yeniden gösterilebilir
      this.res = st.phase === 'inspect' && st.checked ? T.Eval.checkModel(model, { before: r.before, after: r.after }) : null;

      const ionsB = h('div.s7-ions'), ionsA = h('div.s7-ions'), cntB = h('em'), cntA = h('em');
      const cardB = h('div.s7-card.bf', null, h('h4', null, h('span', { text: 'Tepkime öncesi' }), cntB), ionsB);
      const cardA = h('div.s7-card.af', null, h('h4', null, h('span', { text: 'Tepkime sonrası' }), cntA), ionsA);
      const pel = h('div.mpanel.aq.s7-ap', null, h('div.pempty', { text: 'Çalıştırınca atomlar burada yeniden düzenlenir.' }));
      const cap = h('div.s7-cap');
      // dikey telefonda ortadaki kart ince şerittir; "▶ İzle" ile sol alanı kaplayan büyük pencereye açılır
      const midBtn = h('button.s7-mid-tg', { type: 'button' });
      const midT = h('span', { text: 'Tanecikler etkileşirken' });
      const mid = h('div.s7-card.mid', null, h('h4', null, midT, midBtn), pel, cap);
      const trio = h('div.s7-trio', null, cardB, mid, cardA);
      const segB = h('button', { type: 'button', text: '＋ Öncesine' }), segA = h('button', { type: 'button', text: '＋ Sonrasına' });
      const pool = h('div.s7-pool', null, h('div.s7-seg', { role: 'group', 'aria-label': 'Eklenecek bölüm' }, segB, segA));
      T.shuffleSeed(r.pool, r.no + 21).forEach((sid) => {
        const b = h('button.s7-pc', { type: 'button', title: T.SPECIES[sid].name + ' — seçili bölüme ekle' }, h('img', { alt: '', src: V().thumb(sid) }), h('b', { text: T.speciesLabel(sid) }));
        b.addEventListener('click', () => add(sid));
        pool.appendChild(b);
      });
      const unit = h('div.s7-unit');
      const left = h('div.s7-left', null, trio, unit, pool);
      const critEl = h('ul.s7-crit');
      const msg = h('div.s7-msg');
      const runBtn = h('button.btn.primary.block', { type: 'button' });
      const nextBtn = h('button.btn.block', { type: 'button' });
      const back = h('button.s7-link', { type: 'button', text: 'Arkadaşının modeline dön' });
      // dikey telefonda ölçütler tek satırlık özete katlanır; dokununca açılır
      const csum = h('button.s7-csum', { type: 'button', 'aria-expanded': 'false' });
      const panel = h('div.s7-panel.fx', null, this.macroBtn(), h('h4', { text: 'Doğrulama ölçütleri' }), csum, critEl, msg, h('div.s7-grow'), nextBtn, runBtn, back);
      const wrap = h('div.s7', null, left, panel);
      body.appendChild(wrap);
      this.trioEl = trio; this.runBtn = runBtn; this.panelEl = panel; this.leftEl = left;

      // ortadaki 3B pencere: canlandırma burada oynar (yok olan / yoktan çıkan atomda kırmızı halka)
      const p = V().addPanel(pel, { fitPad: 1.12 });
      V().buyut(mid, { dikey: false });
      this.panels = [p];
      p.onUpdate((dt) => { if (this.rearr) this.rearr.update(dt); });
      this.refit = null;
      const isP = () => document.documentElement.classList.contains('phone-p');
      const setMid = (open) => {
        clearTimeout(this._midTmr);
        mid.classList.toggle('open', open);
        if (open) left.scrollTop = 0;
        midBtn.textContent = open ? '✕ Kapat' : '▶ İzle';
        midBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
        if (this.refit) this.refit(); // pencere açılıp kapanınca kartların yüksekliği değişir
        if (open && this.rearr) requestAnimationFrame(() => { if (this.rearr) p.fit(true, this.rearr.fitBoth()); });
      };
      midBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (mid.classList.contains('open')) { setMid(false); return; }
        setMid(true);
        if (this.rearr && !this.busy) this.rearr.play(); // biten canlandırmayı baştan oynat
      });
      setMid(false);
      csum.addEventListener('click', () => {
        const on = panel.classList.toggle('crit-open');
        csum.setAttribute('aria-expanded', on ? 'true' : 'false');
      });
      const stopAnim = () => {
        clearTimeout(this._animTmr);
        if (this.rearr) { this.rearr.dispose(); this.rearr = null; }
        pel.querySelector('.pempty').textContent = 'Çalıştırınca atomlar burada yeniden düzenlenir.';
        cap.textContent = '';
      };

      // dar kartta başlık kesilmesin: sığmıyorsa kısa hâli yazılır
      const midRo = new ResizeObserver(() => {
        if (!mid.isConnected) { midRo.disconnect(); return; }
        midT.textContent = 'Tanecikler etkileşirken';
        if (midT.scrollWidth > midT.clientWidth + 1) midT.textContent = 'Etkileşim';
        [[cardB, 'Tepkime öncesi', 'Öncesi'], [cardA, 'Tepkime sonrası', 'Sonrası']].forEach(([c, uzun, kisa]) => {
          const s = c.querySelector('h4 span'); s.textContent = uzun;
          if (s.scrollWidth > s.clientWidth + 1) s.textContent = kisa;
        });
      });
      [mid, cardB, cardA].forEach((e) => midRo.observe(e));
      const setMsg = (kind, html) => { msg.className = 's7-msg' + (kind ? ' ' + kind : ''); msg.innerHTML = html || ''; };
      const task = () => {
        if (st.phase === 'inspect' && !st.checked) T.App.task({ step: [1, 3], target: trio, text: 'Bu model sence nerede yanlış?',
          hint: B.story + ' Şüphelendiğin taneciklere dokun (emin değilsen boş bırak), sonra <b>▶ Çalıştır ve kontrol et</b>.' });
        else if (st.phase === 'inspect') T.App.task({ step: [1, 3], target: panel, text: 'Şüphelerin doğru çıktı mı?',
          hint: 'Kırmızı çerçeveli tanecikler modeldeki sorunlu yerler. Ölçütlere bak, sonra <b>Modeli geliştirmeye geç</b>.' });
        else T.App.task({ step: [2, 3], target: left, text: 'Modeli geliştir',
          hint: 'Yanlış taneciğe dokun → çıkar. Alttaki şeritte <b>Öncesine / Sonrasına</b> seçip doğrusunu ekle. Sonra <b>▶ Yeniden çalıştır</b>.' });
      };
      const paint = () => {
        const ph = st.phase, checked = !!st.checked, ok = !!(this.res && this.res.pass);
        wrap.classList.toggle('ph-fix', ph === 'fix');
        [['before', ionsB, cntB, cardB], ['after', ionsA, cntA, cardA]].forEach(([sd, box, cnt, card]) => {
          box.innerHTML = '';
          const list = rep(model[sd]), seen = {};
          cnt.textContent = list.length + ' tanecik';
          card.classList.toggle('sel', ph === 'fix' && this.sel === sd);
          if (!list.length) box.appendChild(h('span.s7-empty', { text: 'Boş · alttaki şeritten ekle' }));
          list.forEach((sid) => {
            const i = seen[sid] = (seen[sid] || 0) + 1, key = sd + ':' + sid, ikey = key + ':' + i;
            const tap = (ph === 'inspect' && !checked) || (ph === 'fix' && !this.busy && !ok);
            const cls = (ph === 'inspect' && st.sus.includes(ikey) ? '.sus' : '') + (ph === 'inspect' && checked && ERR.has(key) ? '.hit' : '');
            const el = this.thumb(sid, cls, tap ? 'button' : 'span', tap ? { type: 'button', title: ph === 'fix' ? 'Çıkarmak için dokun' : 'Şüpheli olarak işaretle / kaldır' } : null);
            if (tap) el.addEventListener('click', (e) => { e.stopPropagation(); if (ph === 'fix') remove(sd, sid); else toggleSus(ikey); });
            box.appendChild(el);
          });
        });
        critEl.innerHTML = '';
        // geçmeyen korunum ölçütlerinin yanında modeldeki sayılar: önce → sonra
        const diff = {};
        if (this.res && this.res.charge) {
          const n = this.res.counts, q = this.res.charge;
          diff.counts = n.mismatch.map((e) => e + ': ' + (n.before[e] || 0) + ' → ' + (n.after[e] || 0)).join('; ');
          diff.charge = T.fmtCharge(q.before) + ' → ' + T.fmtCharge(q.after);
        }
        T.Eval.CRITERIA.forEach(({ key: k, short: t, full }) => {
          const c = this.res && this.res.criteria.find((x) => x.key === k);
          critEl.appendChild(h('li' + (c ? (c.pass ? '.pass' : '.fail') : ''), { title: full }, h('i', { text: c ? (c.pass ? '✓' : '✕') : '?' }), h('span', null, h('span', { text: t }), c && !c.pass && diff[k] ? h('em', { text: diff[k] }) : null)));
        });
        const cr = this.res ? this.res.criteria : null, nC = T.Eval.CRITERIA.length;
        const bad = cr ? cr.filter((c) => !c.pass).length : 0;
        csum.className = 's7-csum' + (cr ? (bad ? ' bad' : ' good') : '');
        csum.innerHTML = '<span>' + (!cr ? 'Doğrulama ölçütleri · ' + nC + ' ölçüt' : bad ? '✕ ' + bad + ' ölçüt kırmızı · ' + (nC - bad) + ' ✓' : '✓ ' + nC + ' ölçüt sağlandı') +
          '</span><em>Ölçütler <i class="ar" aria-hidden="true">▾</i></em>';
        runBtn.textContent = this.busy ? 'Model çalışıyor…' : ph === 'inspect' ? '▶ Çalıştır ve kontrol et' : '▶ Yeniden çalıştır';
        runBtn.disabled = this.busy;
        runBtn.classList.toggle('pulse', ph === 'inspect' && !checked && !this.busy);
        show(runBtn, !((ph === 'inspect' && checked) || ok));
        show(nextBtn, (ph === 'inspect' && checked) || ok);
        nextBtn.className = 'btn block pulse ' + (ok ? 'success' : 'primary');
        nextBtn.textContent = ok ? 'Açıklamaya geç\u00a0→' : 'Modeli geliştirmeye geç\u00a0→';
        show(back, ph === 'fix' && !ok && !this.busy);
        show(pool, ph === 'fix' && !ok); // model doğrulanınca ekleme şeridinin işi biter
        unit.innerHTML = unitNote(model); show(unit, !!unit.innerHTML);
        segB.classList.toggle('on', this.sel === 'before'); segA.classList.toggle('on', this.sel === 'after');
        pool.querySelectorAll('.s7-pc').forEach((b) => { b.disabled = this.busy || ok; });
        fit();
      };
      const changed = (txt) => { this.res = null; stopAnim(); setMsg('', txt || ''); S.save(); paint(); };
      const add = (sid) => {
        const sd = this.sel;
        if (rep(model[sd]).length >= 10) { U.toast('Bir bölüme en fazla 10 tanecik ekleyebilirsin.'); return; }
        model[sd][sid] = (model[sd][sid] || 0) + 1;
        changed(T.speciesLabel(sid) + (sd === 'before' ? ' öncesine' : ' sonrasına') + ' eklendi.');
      };
      const remove = (sd, sid) => {
        model[sd][sid]--; if (!model[sd][sid]) delete model[sd][sid];
        this.sel = sd;
        changed(T.speciesLabel(sid) + ' çıkarıldı.');
      };
      const toggleSus = (k) => {
        const i = st.sus.indexOf(k);
        if (i < 0) st.sus.push(k); else st.sus.splice(i, 1);
        S.save();
        setMsg('', st.sus.length ? st.sus.length + ' taneciği şüpheli olarak işaretledin.' : '');
        paint();
      };
      const susFeedback = () => {
        const marked = new Set(st.sus.map((k) => k.split(':').slice(0, 2).join(':')));
        const nm = (k) => '<b>' + T.speciesLabel(k.split(':')[1]) + '</b>';
        const right = [...marked].filter((k) => ERR.has(k)), wrong = [...marked].filter((k) => !ERR.has(k)), miss = [...ERR].filter((k) => !marked.has(k));
        st.susScore = { right: right.length, wrong: wrong.length, miss: miss.length };
        // dokunulamayan hata: bir bölümde olması gereken tanecik türü hiç yok (o bölümde yanlış tanecik yoksa söylenir)
        const SN = { before: 'tepkime öncesinde', after: 'tepkime sonrasında' };
        const lack = SIDES.filter((sd) => Object.keys(r[sd]).some((sid) => !B[sd][sid]) && ![...ERR].some((k) => k.startsWith(sd + ':')));
        const lackT = lack.length ? ' Ayrıca ' + lack.map((sd) => SN[sd]).join(' ve ') + ' bir tanecik türü <b>eksik</b>.' : '';
        if (!marked.size) {
          if (!ERR.size) return ['warn', '<b>Modelde yanlış çizilmiş tanecik yok.</b>' + lackT + ' Kırmızı ölçütlere bak.'];
          return ['bad', '<b>Model bilimsel açıdan tutarlı değil.</b> Kırmızı ölçütlere ve kırmızı çerçeveli taneciklere bak.' + lackT];
        }
        let t = right.length ? '✓ ' + right.map(nm).join(', ') + ' için şüphen doğruydu. ' : '';
        if (miss.length) t += 'Gözden kaçan: ' + miss.map(nm).join(', ') + '. ';
        if (wrong.length) t += wrong.map(nm).join(', ') + ' aslında doğruydu.';
        t += lackT;
        return [right.length === ERR.size && !wrong.length ? 'ok' : 'warn', t];
      };
      const finish = () => {
        if (!this.busy) return;
        this.busy = false; this.runs++; st.runs = this.runs;
        const res = this.res = T.Eval.checkModel(model, { before: r.before, after: r.after });
        // telefonda pencere kısa süre sonra kapanır: kırmızı çerçeveler kartlarda görünsün
        if (isP()) this._midTmr = setTimeout(() => { if (!this.busy) setMid(false); }, 1500);
        cap.textContent = res.pass ? '✓ Atomlar yeniden düzenlendi; hiçbiri yok olmadı, yoktan çıkmadı.'
          : res.counts.mismatch.length ? 'Kırmızı halka: modelde eksik ya da fazla gösterilen atom.'
            : 'Atomlar eşit, ama model tepkimeye uymuyor. Kırmızı ölçütlere bak.';
        if (st.phase === 'inspect') {
          st.checked = true; T.Audio.error();
          const [k, t] = susFeedback();
          setMsg(k, t);
        } else if (res.pass) {
          T.Audio.success(); st.fixed = true;
          setMsg('ok', '<b>✓ Model doğrulandı.</b> Bu görevin beş ölçütü sağlandı.');
          T.App.task({ step: [2, 3], target: nextBtn, text: 'Model geliştirildi!', hint: '<b>Açıklamaya geç</b> düğmesiyle son adıma geç.' });
        } else {
          T.Audio.error();
          setMsg('bad', '<b>' + res.fb.title + '.</b> ' + res.fb.text);
        }
        S.save(); paint();
        // şerit gizlenince ortadaki kart uzar: canlandırma yeni boya oturur
        if (res.pass) requestAnimationFrame(() => { if (this.rearr && !this.busy) p.fit(true, this.rearr.fitBoth()); });
        if (!res.pass) task();
      };
      this.run = () => {
        if (this.busy) return;
        if (!rep(model.before).length || !rep(model.after).length) { setMsg('warn', 'Modelin çalışması için iki bölümde de tanecik olmalı.'); return; }
        stopAnim();
        this.busy = true;
        setMsg('', 'Model çalışıyor… Ortadaki bölümü izle.');
        paint();
        pel.querySelector('.pempty').textContent = '';
        cap.textContent = 'Tanecikler etkileşiyor, atomlar yeniden düzenleniyor…';
        if (isP()) setMid(true);
        // tanecikler kartın biçimine göre dizilir: dar ve uzun kartta alt alta (etiketler çakışmaz)
        const box = pel.getBoundingClientRect(), asp = box.width && box.height ? U.clamp(box.width / box.height, 0.35, 1.6) : 1.6;
        // model doğruysa şerit gizlenecek: tek sütun kararı kartın uzayacağı boya göre verilir
        const tall = box.height + (T.Eval.checkModel(model, { before: r.before, after: r.after }).pass ? pool.offsetHeight : 0);
        const R = this.rearr = new T.Rearranger(p, model.before, model.after, { duration: 4.5, aspect: asp, rowGap: asp < 1 ? 0.8 : 0,
          cols: (n) => (box.width && box.width < 200 && tall / n >= (box.width < 160 ? 60 : 105) ? 1 : 0) }); // çok dar kart: yükseklik yetiyorsa tek sütun
        p.fit(true, R.fitBoth());
        R.play(finish);
        // sekme arka plandaysa da sonuç gelsin
        this._animTmr = setTimeout(() => { if (this.busy && this.rearr === R) { R.seek(1); finish(); } }, 6500);
      };
      this.toFix = () => {
        if (st.phase !== 'inspect' || !st.checked) return;
        st.phase = 'fix'; S.save();
        setMsg('', 'Kırmızı ölçütleri yeşile çevir: yanlış taneciğe dokun, doğrusunu alttan ekle.');
        paint(); task(); left.scrollTop = 0;
      };
      this.setModel = (m) => {
        SIDES.forEach((sd) => { Object.keys(model[sd]).forEach((k) => delete model[sd][k]); Object.assign(model[sd], m[sd]); });
        changed('');
      };
      runBtn.addEventListener('click', () => this.run());
      nextBtn.addEventListener('click', () => { if (this.res && this.res.pass) this.showJustify(); else this.toFix(); });
      back.addEventListener('click', () => this.setModel(B));
      segB.addEventListener('click', () => { this.sel = 'before'; paint(); });
      segA.addEventListener('click', () => { this.sel = 'after'; paint(); });
      cardB.addEventListener('click', () => { if (st.phase === 'fix') { this.sel = 'before'; paint(); } });
      cardA.addEventListener('click', () => { if (st.phase === 'fix') { this.sel = 'after'; paint(); } });
      const fit = this.refit = this.fitWatch(wrap);
      if (this.res) { const [k, t] = susFeedback(); setMsg(k, t); }
      paint(); task();
    },

    /* ---------- 3: Açıkla (öğretmenin açık uçlu sorusu) ---------- */
    showJustify() {
      this.cleanup();
      const body = this.body, B = this.broken, r = this.r, ERR = this.errKeys();
      T.App.reactionChip(r, 'Arkadaşının modelindeki tepkime');
      body.innerHTML = '';
      const st = S.data.s7, m = st.model;
      const side = (o, sd, mark) => h('div.s7-ions', null, rep(o).map((sid) =>
        this.thumb(sid, mark === 'err' && ERR.has(sd + ':' + sid) ? '.x' : mark === 'new' && B[sd][sid] !== o[sid] ? '.nw' : '')));
      const row = (title, cls, o, mark) => h('div.s7-card.cmp.' + cls, null, h('h4', null, h('span', { text: title })),
        h('div.s7-cmpr', null, side(o.before, 'before', mark), h('span.s7-arr', { text: '→', 'aria-hidden': 'true' }), side(o.after, 'after', mark)));
      const left = h('div.s7-left', null, row('Arkadaşının modeli', 'f', B, 'err'), row('Senin geliştirdiğin model', 'y', m, 'new'),
        h('div.s7-okrow', null, h('div.s7-ok', { text: '✓ Bu görevin beş ölçütü sağlandı' }), this.macroBtn()));
      const ta = h('textarea.justify-box', { placeholder: 'Yanıtını buraya yaz…', 'aria-label': 'Açık uçlu soru yanıtın' });
      ta.value = S.data.justification || '';
      const ideas = h('div.idea-list');
      const upd = () => {
        const ev = T.Eval.evaluateJustification(ta.value);
        ideas.innerHTML = '';
        // sözcük eşleşmesi yalnızca ipucu: doğruluğa karar vermez (öğretmen değerlendirir)
        ideas.appendChild(h('small', { html: 'Yanıtında geçen konular <i>· ipucu, puan değildir</i>' }));
        IDEAS_ORDER(ev).forEach((i) => ideas.appendChild(h('span.idea' + (ev.hits.includes(i) ? '.seen' : ''), { text: (ev.hits.includes(i) ? '• ' : '') + i.label })));
        if (ev.contra.length) ideas.appendChild(h('div.idea-warn', { html: '⚠ <b>Yeniden oku:</b> ' + ev.contra.map((c) => '“' + T.escapeHtml(c) + '”').join(', ') + ' korunum ilkesiyle çelişiyor gibi görünüyor. Arkadaşının modelindeki hatayı anlatıyorsan sorun yok.' }));
        return ev;
      };
      ta.addEventListener('input', () => { S.data.justification = ta.value; S.save(); upd(); send.textContent = 'Yanıtımı gönder'; });
      const fb = h('div.s7-msg', { role: 'status' });
      const setMsg = (kind, html) => { fb.className = 's7-msg' + (kind ? ' ' + kind : ''); fb.innerHTML = html || ''; };
      const send = h('button.btn.primary', { type: 'button', text: 'Yanıtımı gönder' });
      const backB = h('button.btn.ghost', { type: 'button', text: '← Modele dön' });
      backB.addEventListener('click', () => { st.fixed = false; st.phase = 'fix'; S.save(); this.showFix(); });
      const actions = h('div.s7-row', null, h('span.s7-skill', { text: 'Ölçülen beceri: model eleştirme + gerekçelendirme' }), backB, send);
      const panel = h('div.s7-panel.q', null, h('div.s7-q', { text: question(B) }), ta, U.chemInput(ta), ideas, fb, actions);
      const ex = h('div.s7.ex', null, left, panel);
      body.appendChild(ex);
      // yatay telefonda yönlendirici sorular, öğrencinin kendi modelinin yerinde görünür
      const place = () => {
        if (!ex.isConnected) { window.removeEventListener('resize', place); return; }
        const c = document.documentElement.classList, side = ex.classList.contains('ask') && c.contains('phone-l') && !c.contains('phone-p');
        if (side && fb.parentElement !== left) left.appendChild(fb);
        if (!side && fb.parentElement !== panel) panel.insertBefore(fb, actions);
      };
      window.addEventListener('resize', place);
      this.leftEl = left;
      this.fitWatch(body.querySelector('.s7'))();
      T.App.task({ step: [3, 3], target: ta, text: 'Düzeltmeni açıkla',
        hint: 'Öğretmenin sorusunu kendi düzeltmenle ilişkilendirerek yanıtla. Bitince <b>Yanıtımı gönder</b>.' });
      upd();
      // örnek yanıt: ilk modeldeki hata, düzeltme ve gözlem (BROKEN.sample) + korunum
      const SAMPLE = B.sample + ' Bağlar değişebilir veya yeni bağlar oluşabilir; atomlar yeniden düzenlenir. Düzeltilmiş modelde her atom türünün sayısı ve toplam yük korundu.';
      let warnedFor = null; // çelişki uyarısı bir kez gösterilir; aynı metinle ikinci basışta gönderilir
      let asked = false;    // yönlendirici sorular bir kez sorulur; ikinci basışta yanıt olduğu gibi gönderilir
      const guide = (ev) => {
        const g = T.Eval.justifyGuide(ta.value, B);
        if (!g.open.length && !g.gen) return false;
        const korun = !ev.contra.length && ev.hits.some((i) => i.key === 'korun');
        setMsg('ask', (g.open.length ? '<div>' + (korun ? '<b>Korunum ilkelerini belirtmişsin.</b> Şimdi modelindeki değişiklikleri açıkla:' : '<b>Modelindeki değişiklikleri açıkla:</b>') + '<ul>' + g.open.map((q) => '<li>' + q + '</li>').join('') + '</ul></div>' : '') +
          (g.gen ? '<div><b>Şu cümleyi düzelt:</b> Her iyonik bileşik suda çözünmez. “Suda çözünen iyonik bileşikler çözeltide ayrı iyonlarıyla temsil edilir.”</div>' : ''));
        ex.classList.add('ask'); place();
        send.textContent = 'Böyle gönder';
        requestAnimationFrame(() => { [ex, panel].forEach((s) => { if (s.scrollHeight > s.clientHeight + 1) s.scrollTop = s.scrollHeight; }); });
        return true;
      };
      send.addEventListener('click', () => {
        const ev = upd();
        if (ev.words < 4) { T.Audio.error(); setMsg('warn', '<b>Önce yanıtını yaz.</b>'); return; }
        if (!asked) { asked = true; if (guide(ev)) { if (ev.contra.length) warnedFor = ta.value; return; } }
        if (ev.contra.length && warnedFor !== ta.value) {
          warnedFor = ta.value;
          setMsg('warn', '<b>Göndermeden önce yeniden oku.</b> Yanıtında korunum ilkesiyle çelişen ifadeler var: ' + ev.contra.map((c) => '“' + T.escapeHtml(c) + '”').join(', ') + '. Böyle mi düşünüyorsun? Yine de göndermek istersen düğmeye bir kez daha bas.');
          return;
        }
        T.Audio.success();
        st.justified = true; st.soru = question(B); S.save();
        ex.classList.remove('ask'); place(); window.removeEventListener('resize', place);
        ta.readOnly = true; backB.remove(); send.remove(); panel.classList.add('done');
        setMsg('ok', '<b>✓ Yanıtın kaydedildi.</b> Doğruluğunu öğretmenin değerlendirecek. Yanıtını örnekle karşılaştır.');
        panel.insertBefore(h('details.s7-sample', { open: 'open' }, h('summary', { text: 'Örnek yanıtla karşılaştır' }), h('p', { text: SAMPLE })), fb);
        const nb = h('button.btn.success.pulse', { type: 'button', text: 'Öğrenme özetini gör\u00a0→' });
        nb.addEventListener('click', () => this.showSummary());
        actions.appendChild(nb);
        // scrollIntoView dış kapları da kaydırıp düzeni kaydırıyordu: yalnızca panelin kendisi kayar
        // telefon dikeyde kayan öğe tüm sayfa (.s7): örnek yanıt görünsün diye oraya kaydır
        requestAnimationFrame(() => {
          const sc = panel.scrollHeight > panel.clientHeight + 1 ? panel : panel.closest('.s7');
          if (!sc || sc.scrollHeight <= sc.clientHeight + 1) return;
          if (sc === panel) { sc.scrollTop = sc.scrollHeight; setTimeout(() => { sc.scrollTop = sc.scrollHeight; }, 250); } // yerleşim oturunca düğme de görünsün
          else sc.scrollTo({ top: sc.scrollTop + panel.querySelector('.s7-sample').getBoundingClientRect().top - sc.getBoundingClientRect().top - 8, behavior: 'smooth' });
        });
        T.App.task({ step: [3, 3], target: nb, text: 'Aşama tamamlandı!', hint: '<b>Öğrenme özetini gör</b> düğmesiyle tepkimeyi tamamla.' });
      });
    },

    showSummary() {
      this.cleanup();
      const body = this.body, d = S.data, r = S.reaction;
      T.App.reactionChip(r);
      T.App.task(null);
      T.App.complete(7);
      const rec = d.completedReactions[r.id] = Object.assign({}, d.completedReactions[r.id], { at: new Date().toISOString().slice(0, 10) });
      S.save();
      body.innerHTML = '';
      U.$('#ws-title').textContent = 'Tepkime tamamlandı';
      U.$('#ws-sub').textContent = 'Üç yüzü yan yana gör, kendini değerlendir ve sıradaki keşfini seç.';
      U.$('#ws-head').classList.add('show-title');
      U.$('#ws-kicker').textContent = '7 aşamanın hepsi bitti';
      const ek = U.$('#wt-stage'); if (ek) ek.textContent = 'Tepkime tamamlandı';
      const SP = T.SPECIES, esc = T.escapeHtml;
      const t6 = d.tasks6 || {};
      const tries = (k) => (t6[k] ? t6[k].tries : 0);
      const hints = Math.max(d.hintsUsed.before || 0, d.hintsUsed.after || 0);
      const sec = (title, note) => h('div.fin-sec', null, h('b', { text: title }), note ? h('span', { text: note }) : null);
      const wrap = h('div.summary-wrap.fin');

      /* --- başlık: 7/7 halkası, tepkime adı, açılan kanıt rozeti --- */
      const cats = evidenceOf(r);
      const before = new Set();
      Object.keys(d.completedReactions).forEach((id) => { if (id !== r.id && T.REACTIONS[id]) evidenceOf(T.REACTIONS[id]).forEach((c) => before.add(c)); });
      const fresh = cats.filter((c) => !before.has(c));
      const badgeCat = EV[fresh[0] || cats[0]];
      wrap.appendChild(h('div.fin-head', null,
        h('div.fin-ring', { html: '<div><b>7/7</b><small>aşama</small></div>' }),
        h('div.fin-title', null,
          h('div.fin-kicker', { text: '🎉 Tebrikler · Başta sordun:' }),
          h('h3', { html: 'Maddeler karıştığında <b>kimyasal tepkime gerçekleştiğini</b> nasıl anlarız?' }),
          h('p.fin-lead', { text: 'Artık bu tepkime için üç yüzle cevaplayabilirsin: gördüğünle, modellediğinle ve yazdığınla.' })),
        badgeCat ? h('div.fin-badge', null, h('i', { text: badgeCat.ic }), h('b', { text: badgeCat.t + ' göstergesi' }), h('small', { text: fresh.length ? 'Koleksiyonuna eklendi' : 'Koleksiyonunda vardı' })) : null));

      const grid = h('div.fin-grid');
      const main = h('div.fin-col'), side = h('div.fin-col');
      grid.append(main, side);
      wrap.appendChild(grid);

      /* --- üç yüz yan yana: öğrencinin kendi gözlemi, modeli ve denklem --- */
      const tr = (r.track || []).find((t) => !t.spectator), spec = (r.track || []).find((t) => t.spectator);
      const ion = tr && SP[tr.from] && SP[tr.from].kind === 'ion' && SP[tr.from].atoms.length === 1 ? SP[tr.from] : null; // tek atomlu iyona "atom" denmez
      const yer = (sid, ek) => T.speciesLabel(sid) + (SP[sid].kind === 'crystal' ? ' katısı' : ' taneciği') + ek;
      let to = null, microTxt = 'Atomlar yeniden düzenlendi; türleri ve sayıları korundu.';
      if (tr && SP[tr.from]) {
        to = Object.keys(r.after || {}).find((k) => k !== tr.from && SP[k] && SP[k].atoms.some((a) => a.el === tr.el));
        microTxt = (ion ? '<b>' + ion.name + '</b> (' + ion.f + ')' : '<b>' + tr.el + '</b> atomu ' + yer(tr.from, 'ndan').replace('taneciğindan', 'taneciğinden')) + (to ? ' ' + yer(to, 'na').replace('taneciğina', 'taneciğine') + ' geçti.' : ' ürünlere geçti.');
        if (r.simple && ion && to) microTxt = '<b>' + ion.name + '</b> (' + ion.f + ') çökeleğe geçti; bu modelde ' + T.speciesLabel(to) + ' katısıyla gösterilir.';
        if (spec && SP[spec.from]) microTxt += ' ' + SP[spec.from].f + ' değişmeden kaldı.';
      }
      if (r.micro) microTxt = r.micro;
      const eqEl = h('div.fin-eq');
      T.renderEquation(eqEl, r, null);
      main.appendChild(sec('Senin cevabın · üç yüz', 'Aynı olay, üç farklı dil'));
      main.appendChild(h('div.fin-tri', null,
        h('div.fin-lv.macro', null, h('b', { text: '👁 Ne gördüm?' }),
          h('p.fin-quote', { text: d.observation ? '“' + d.observation + '”' : r.okText }),
          h('small', { text: d.obsTeacher ? 'Öğretmen değerlendirmesi bekliyor' : d.observation ? 'Senin gözlem cümlen' : 'Gözlem' })),
        h('div.fin-lv.micro', null, h('b', { text: '⚛ Neden oldu?' }), h('p', { html: microTxt }), h('small', { text: 'Tanecik düzeyi' })),
        h('div.fin-lv.sym', null, h('b', { text: '✎ Nasıl yazdım?' }), eqEl, h('small', { html: stateLink(r) }))));
      /* --- tek büyük fikir: açılıştaki fikir bu tepkimenin modelinde görülür (genel kanıt gibi sunulmaz) --- */
      const sumAt = (m) => Object.values(T.countAtoms(m || {})).reduce((a, b) => a + b, 0);
      const cB = T.countAtoms(r.before), cA = T.countAtoms(r.after);
      const perEl = T.EL_ORDER.filter((e) => cB[e] || cA[e]).map((e) => '<span class="nw">' + e + ' ' + (cB[e] || 0) + ' → ' + (cA[e] || 0) + '</span>').join(' · ');
      const nb4 = sumAt(r.before), naf = sumAt(r.after);
      main.appendChild(h('div.fin-big', null, h('i', { text: '⚖️', 'aria-hidden': 'true' }),
        h('span', { html: '<b>Tek büyük fikir</b> <em>✓ bu tepkimenin modelinde:</em> ' + '<b>Atom türleri</b> aynı · <b>her türün atom sayısı</b> aynı: <b>' + perEl + '</b> (toplam ' + nb4 + ' → ' + naf + ') · <b>toplam yük</b> ' + T.fmtCharge(T.totalCharge(r.before)) + ' → ' + T.fmtCharge(T.totalCharge(r.after)) + '. Atomlar farklı biçimlerde bir araya geldi.' + (T.gasNote(r) ? '<small>' + T.gasNote(r) + '</small>' : '') })));

      /* --- yolculuk: puan değil, nasıl öğrendiğin --- */
      const tagT = (n, txt, grow) => ({ n, txt, grow });
      const s5 = T.s5Ozet(d, r);
      const steps = [
        tagT(1, d.obsTeacher ? 'öğretmen bakacak' : d.obsTries > 1 ? d.obsTries + '. deneme' : 'ilk deneme', d.obsTries > 1),
        tagT(2, hints ? hints + ' ipucu' : 'ipucusuz', !!hints),
        tagT(3, d.trackLog.length ? T.trackKinds(r, d.trackLog.length) : 'izlendi', false),
        tagT(4, (d.testRuns || 1) + ' kez', (d.testRuns || 1) > 1),
        tagT(5, s5 ? s5.etiket : 'tamamlandı', !!s5 && !s5.tam),
        tagT(6, (tries('micro') + tries('macro') + tries('sym')) > 3 ? 'denedin' : 'hızlı', (tries('micro') + tries('macro') + tries('sym')) > 3),
        tagT(7, 'öğretmende', false)
      ];
      /* --- öz değerlendirme (üstbiliş) --- */
      const CAN = [
        'Göstergeleri gözlemleyip bir tepkime gerçekleşip gerçekleşmediğini diğer verilerle birlikte yorumlarım.',
        'Atom türlerinin, her türün atom sayısının ve toplam yükün <b>korunduğunu</b> modelle gösteririm.',
        'Aynı tepkimeyi <b>üç gösterim</b> arasında çevirebilirim.'
      ];
      const LV = ['Henüz değil', 'Biraz', 'Eminim'];
      rec.self = rec.self || [];
      main.appendChild(sec('Artık bunları yapabiliyor musun?', 'Kendini değerlendir'));
      main.appendChild(h('ul.fin-can', null, CAN.map((txt, i) => {
        const btns = LV.map((l, j) => {
          const b = h('button' + (rec.self[i] === j ? '.on' : ''), { type: 'button', text: l, 'aria-pressed': String(rec.self[i] === j) });
          b.addEventListener('click', () => {
            rec.self[i] = j; S.save();
            b.parentNode.querySelectorAll('button').forEach((x) => { const on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-pressed', String(on)); });
          });
          return b;
        });
        return h('li', null, h('span', { html: txt }), h('span.fin-rate', { role: 'group', 'aria-label': 'Kendi değerlendirmen' }, btns));
      })));

      main.appendChild(sec('Etkinlik aşamaları', 'Puan değil, nasıl öğrendiğin'));
      main.appendChild(h('ol.fin-path', null, steps.map((s) => h('li', null,
        h('span.dot', { text: '✓' }), h('b', { text: S.STAGES[s.n - 1].short }), h('em' + (s.grow ? '.grow' : ''), { text: s.txt })))));

      /* --- öğrenci kayıt tablosu: isteğe bağlı, kapalı başlar; yazılanlar rapora tablo olarak girer --- */
      const log = h('details.fin-log', null, h('summary', { html: '📓 Düşüncem nasıl değişti? <small>kendi cümlelerinle yaz</small>' }));
      const rows = h('div.fl-rows'), LOG = rec.log && rec.log.length ? rec.log : [['', '', '']];
      const grow = (t) => { t.style.height = ''; if (t.offsetParent && t.scrollHeight > t.clientHeight) t.style.height = t.scrollHeight + 2 + 'px'; };
      const addRow = (vals) => rows.appendChild(h('div.fl-r', null, LOG_HEAD.map((t, i) => {
        const x = h('textarea', { rows: 2, maxlength: 240 });
        x.value = vals[i] || '';
        U.chemInput(x);
        x.addEventListener('input', () => { vals[i] = x.value; rec.log = LOG; S.save(); grow(x); });
        return h('label', null, h('span', { text: t }), x);
      })));
      LOG.forEach(addRow);
      const add = h('button.fl-add', { type: 'button', text: '+ Satır ekle', hidden: LOG.length > 2 });
      add.addEventListener('click', () => { const v = ['', '', '']; LOG.push(v); addRow(v).querySelector('textarea').focus(); add.hidden = LOG.length > 2; });
      const hist = modelHistory(), oth = otherTests(), nOk = oth.filter((x) => x[0]).length;
      log.append(rows, h('div.fl-a', null, add, h('span', { html: T.more('Örnek', '<ul class="fl-s">' + LOG_SAMPLE.map((s) => '<li>' + s.join(' <b>→</b> ') + '</li>').join('') + '</ul>') })));
      if (hist) log.appendChild(h('p.fl-h', { html: hist }));
      if (oth.length) log.appendChild(h('p.fl-d', { html: '<b>Diğer tepkimelerim:</b> ' + (oth.length < 4 ? oth.map((x) => x[1]).join(' · ') : 'ilk sınamada geçen ' + nOk + ' / ' + oth.length + ' ' + T.more('Liste', oth.map((x) => x[1]).join('<br>'))) }));
      log.addEventListener('toggle', () => { if (log.open) { rows.querySelectorAll('textarea').forEach(grow); log.scrollIntoView({ block: 'nearest' }); } });

      /* --- yan sütun: kendine sor, koleksiyon, öneri --- */
      const tn = tr ? tr.name.match(/^(\S+)(?: \((.+)\))?$/) : null; // "hidrojen (HCl molekülündeki)": hangi molekülden geldiği belirtilir
      const ask = ion && to ? (r.simple ? 'Modeldeki ' : '') + yer(to, 'ndaki') + ' <b>' + ion.name[0].toLocaleLowerCase('tr-TR') + ion.name.slice(1) + '</b> karışımdan önce neredeydi?'
        : tn && tn[2] ? tn[2] + ' <b>' + tn[1] + '</b> atomu tepkimeden sonra nerede?'
          : 'Ürünlerdeki <b>' + (tr ? tr.name : 'atom') + '</b> atomu karışımdan önce neredeydi?';
      const ta = h('textarea', { rows: 2, maxlength: 240, placeholder: ion ? ion.f + ' iyonu önce…' : (tr ? tr.el : 'Atom') + (tn && tn[2] ? ' atomu sonra…' : ' atomu önce…'), 'aria-label': 'Kendine sor cevabın' });
      ta.value = rec.reflect || '';
      ta.addEventListener('input', () => { rec.reflect = ta.value; S.save(); });
      side.appendChild(h('div.fin-reflect', null,
        h('b', { text: '🤔 Kendine sor' }),
        h('p', { html: ask + ' Bir arkadaşına <b>tek cümleyle</b> anlatır gibi yaz.' }),
        ta, U.chemInput(ta)));
      ta.addEventListener('focus', () => ta.parentNode.classList.add('yaz')); // simge tuşları yazmaya başlayınca açılır, sonra kapanmaz (düğmeler dokunurken kaymasın)
      side.appendChild(log);

      const doneIds = Object.keys(d.completedReactions).filter((id) => T.REACTIONS[id]);
      const got = new Set();
      doneIds.forEach((id) => evidenceOf(T.REACTIONS[id]).forEach((c) => got.add(c)));
      const total = T.REACTION_LIST.length;
      side.appendChild(sec('Gösterge koleksiyonun', doneIds.length + ' / ' + total + ' tepkime'));
      side.appendChild(h('div.fin-meter', null, h('i', { style: { width: Math.round(doneIds.length / total * 100) + '%' } })));
      side.appendChild(h('div.fin-ev', null, Object.keys(EV).map((k) => h('span' + (got.has(k) ? '.got' : ''), { text: EV[k].ic + ' ' + EV[k].t }))));

      const left = T.REACTION_LIST.filter((x) => !d.completedReactions[x.id]);
      const next = left.find((x) => evidenceOf(x).some((c) => !got.has(c))) || left[0];
      const startWith = (id) => {
        S.reset();
        if (id) { S.data.reaction = id; S.save(); }
        T.Lab.setReaction(id ? T.REACTIONS[id] : null);
        T.Stage1.passed = false; T.Stage1.panelOpen = !id;
        U.$('#obs-feedback').classList.add('hidden');
        U.$('#obs-text').value = '';
        T.App.renderStepper();
        T.App.go(1, true);
      };
      if (next) {
        const nc = evidenceOf(next).find((c) => !got.has(c));
        side.appendChild(h('div.fin-next', null, h('i', { text: '🧪' }), h('div', null,
          h('b', { text: 'Sıradaki öneri: ' + next.name }),
          h('span', { html: nc ? 'Henüz <b>' + EV[nc].t.toLocaleLowerCase('tr-TR') + '</b> göstergesi görmedin. Bu tepkimede ne olacağını tahmin edebilir misin?' : 'Yeni bir tepkimede aynı üç yüzü bulabilir misin?' }))));
      } else {
        side.appendChild(h('div.fin-next', null, h('i', { text: '🏆' }), h('div', null, h('b', { text: 'Tüm tepkimeleri tamamladın!' }), h('span', { text: 'İstediğin tepkimeyi yeniden inceleyebilirsin.' }))));
      }
      {
        // öğrenci raporu: yazdırılır ya da PDF olarak kaydedilir; hiçbir veri internete gönderilmez
        side.appendChild(h('button.btn.ghost.fin-print', { type: 'button', text: '📄 Cevaplarımı yazdır / PDF', onclick: () => this.askPrint({ rec, microTxt, CAN, LV }) }));
        const cta = h('div.fin-cta');
        if (next) cta.appendChild(h('button.btn.primary', { text: 'Önerilen tepkimeye geç\u00a0→', onclick: () => startWith(next.id) }));
        cta.appendChild(h('button.btn' + (next ? '.ghost' : '.primary'), { text: next ? 'Başka seç' : '🧪 Tepkime seç', onclick: () => startWith(null) }));
        side.appendChild(cta);
      }

      /* --- ayrıntılı öğrenme özeti (açılır) --- */
      const det = h('details.fin-more');
      det.appendChild(h('summary', { text: '📄 Ayrıntılı öğrenme özeti ve kazanımlar' }));
      // açılınca içerik görünsün diye sayfayı ayrıntılara kaydır
      // (scrollIntoView dış kapları da kaydırıp telefonda düzeni kaydırıyordu: yalnızca özetin kendi kabı kayar)
      det.addEventListener('toggle', () => {
        if (!det.open) return;
        requestAnimationFrame(() => {
          const sc = det.closest('.summary-wrap');
          if (sc && sc.scrollHeight > sc.clientHeight + 1) sc.scrollTo({ top: sc.scrollTop + det.getBoundingClientRect().top - sc.getBoundingClientRect().top - 8, behavior: 'smooth' });
        });
      });
      det.appendChild(h('div.summary-grid', null,
        h('div.sum-card', { html: '<b>1 · Gözlem</b>“' + esc(d.observation || '') + '”<br>' + (T.Stage1.tempNote() ? T.Stage1.tempNote() + '<br>' : '') + '<span class="muted">' + (d.obsTeacher ? 'Öğretmen değerlendirmesi bekliyor' : d.obsTries + ' denemede tamamlandı') + '</span>' }),
        h('div.sum-card', { html: '<b>2 · Modelini oluştur</b>Kullanılan en yüksek destek düzeyi: ' + (hints ? hints + '. düzey' : 'destek kullanılmadı') }),
        h('div.sum-card', { html: '<b>3 · Atom ve iyon takibi</b>' + (d.trackLog.length ? d.trackLog.length + ' izleme görevi (' + T.trackKinds(r, d.trackLog.length) + ')' : 'Tamamlandı') }),
        h('div.sum-card', { html: '<b>4 · Modeli sına</b>Model ' + (d.testRuns || 1) + ' kez çalıştırıldı' + (S.modelState() === 'ok' ? '' : '<br>' + MODEL_CHANGED) }),
        h('div.sum-card', { html: '<b>5 · Üç gösterim</b>' + (s5 ? s5.satir.map((x) => x[0] + ': ' + x[1]).join('<br>') : 'Makroskobik, tanecik ve sembolik gösterimler ilişkilendirildi') }),
        h('div.sum-card', { html: `<b>6 · Gösterimler arasında geçiş yap</b>Model: ${tries('micro')} · Gözlem: ${tries('macro')} · Denklem: ${tries('sym')} deneme${T.gerNote(t6.micro) ? '<br>Model gerekçesi: ' + T.gerNote(t6.micro) : ''}${T.predictNote(t6.macro) ? '<br>Gözlem tahmini: ' + T.predictNote(t6.macro) : ''}${T.gerNote(t6.macro) ? '<br>Tahmin gerekçesi: ' + T.gerNote(t6.macro) : ''}` }),
        h('div.sum-card', { html: '<b>7 · Hatalı modeli geliştir</b>' + esc((d.justification || '').slice(0, 220)) + ((d.justification || '').length > 220 ? '…' : '') })));
      det.appendChild(h('ul.rules', null,
        h('li.pass', { text: 'Göstergeleri gözlemleyip bir tepkime gerçekleşip gerçekleşmediğini diğer verilerle birlikte yorumlarım.' }),
        h('li.pass', { text: 'Kimyasal tepkimede atom türlerinin, her türün toplam atom sayısının ve toplam elektriksel yükün korunduğunu açıklarım.' }),
        h('li.pass', { text: 'Sulu çözeltideki kuvvetli elektrolitleri ayrı iyonlar, katı çökelekleri kristal yapı olarak modellerim.' }),
        h('li.pass', { text: 'Bir tepkimeyi makroskobik, tanecik ve sembolik düzeyde gösterir; gösterimler arasında geçiş yaparım.' }),
        h('li.pass', { text: 'Fiziksel hâl sembollerini ve katsayıları tanecik modeliyle ilişkilendiririm.' }),
        h('li.pass', { text: 'Bir modeli ölçütlere göre eleştirir, düzeltir ve düzeltmemi gerekçelendiririm.' })));
      const names = doneIds.map((id) => T.REACTIONS[id].name);
      det.appendChild(h('p.small.muted', { text: 'Tamamladığın tepkimeler (' + names.length + ' / ' + total + '): ' + names.join(', ') }));
      main.appendChild(det);

      body.appendChild(wrap);
    },

    /* ---------- Öğrenci raporu (8c) ----------
       Ad ve sınıf yalnızca bu pencerede yazılır, kaydedilmez. Rapor ayrı bir #print-report öğesine kurulur;
       yazdırırken sayfanın geri kalanı gizlenir (@media print). */
    askPrint(ctx) {
      const name = h('input', { type: 'text', maxlength: 60, placeholder: 'Ad Soyad', 'aria-label': 'Ad Soyad', autocomplete: 'off' });
      const cls = h('input', { type: 'text', maxlength: 20, placeholder: 'Sınıf / şube', 'aria-label': 'Sınıf', autocomplete: 'off' });
      const go = h('button.btn.primary', { type: 'button', text: '🖨 Yazdır / PDF olarak kaydet' });
      const box = h('div.pr-ask', null,
        h('h2', { text: '📄 Öğrenci raporu' }),
        h('p.muted', { text: 'Raporu yazdırabilir ya da yazdırma penceresinde “PDF olarak kaydet”i seçip öğretmenine gönderebilirsin. Adın ve sınıfın yalnızca bu raporda görünür; kaydedilmez, internete gönderilmez.' }),
        h('div.pr-fields', null, name, cls), go);
      const close = U.modal(box);
      go.addEventListener('click', () => {
        this.buildReport(ctx, name.value.trim(), cls.value.trim());
        close();
        setTimeout(() => window.print(), 120);
      });
      setTimeout(() => name.focus(), 50);
    },
    buildReport({ rec, microTxt, CAN, LV }, who, cls) {
      const d = S.data, r = S.reaction, esc = T.escapeHtml, lbl = (id) => T.speciesLabel(id);
      const side = (o) => Object.keys(o || {}).map((id) => (o[id] > 1 ? o[id] + ' ' : '') + lbl(id)).join(' + ') || '—';
      const term = (t) => (t.c > 1 ? t.c + ' ' : '') + t.f + '(' + t.s + ')';
      const eq = r.eq ? r.eq.r.map(term).join(' + ') + (r.eq.cat ? ' —' + r.eq.cat.f + '→ ' : ' → ') + r.eq.p.map(term).join(' + ') : '';
      const t6 = d.tasks6 || {}, tries = (k) => (t6[k] ? t6[k].tries : 0);
      const broken = this.broken || T.BROKEN[T.BROKEN_FOR[r.id]], oth = otherTests();
      const s5 = T.s5Ozet(d, r);
      const log = (rec.log || []).filter((x) => x.some((c) => (c || '').trim()));
      const hints = Math.max(d.hintsUsed.before || 0, d.hintsUsed.after || 0);
      const m = d.model || {};
      const row = (k, v) => `<tr><th>${k}</th><td>${v}</td></tr>`;
      const self = CAN.map((c, i) => `<li>${c} — <b>${rec.self && rec.self[i] != null ? LV[rec.self[i]] : 'işaretlenmedi'}</b></li>`).join('');
      let el = document.getElementById('print-report');
      if (!el) { el = h('div#print-report', { 'aria-hidden': 'true' }); document.body.appendChild(el); }
      el.innerHTML = `
        <h1>Tepkimenin Üç Yüzü · Öğrenci raporu</h1>
        <table class="pr-id">${row('Ad Soyad', esc(who) || '&nbsp;')}${row('Sınıf', esc(cls) || '&nbsp;')}${row('Tarih', new Date().toLocaleDateString('tr-TR'))}${row('Tepkime', esc(r.name))}</table>
        <h2>1 · Gözlem</h2><p>“${esc(d.observation || '')}”</p>${T.Stage1.tempNote() ? `<p>${T.Stage1.tempNote()}</p>` : ''}<p class="pr-m">${d.obsTeacher ? '<b>Öğretmen değerlendirmesi bekliyor.</b> Sistem bu gözlemi değerlendiremedi.' : (d.obsTries || 1) + '. denemede kabul edildi.'}</p>
        <h2>2 · Modelini oluştur</h2><p><b>Tepkime öncesi:</b> ${side(m.before)}<br><b>Tepkime sonrası:</b> ${side(m.after)}</p><p class="pr-m">${hints ? 'Kullanılan en yüksek ipucu düzeyi: ' + hints : 'İpucu kullanılmadı'}.</p>
        <h2>3 · Atom ve iyon takibi</h2><p>${microTxt}</p>
        <h2>4 · Modeli sına</h2><p>${S.modelState() === 'ok' ? 'Beş ölçüt sağlandı: ' + T.Eval.CRITERIA.map((c) => c.short.toLocaleLowerCase('tr-TR')).join(', ') + '.' : MODEL_CHANGED}</p><p class="pr-m">Model ${d.testRuns || 1} kez çalıştırıldı.</p>${modelHistory() ? `<p class="pr-h">${modelHistory()}</p>` : ''}
        <h2>5 · Üç gösterim</h2><p class="pr-eq">${eq}</p>${s5 ? `<p>${s5.satir.map((x) => `<b>${x[0]}:</b> ${x[1]}`).join(' · ')}</p>${s5.gerIlk ? `<p class="pr-m">İlk seçtiği gerekçe: “${s5.gerIlk}”</p>` : ''}` : ''}${r.simple ? `<p class="pr-m">${r.eq.tag}. ${r.simple}</p>` : ''}
        <h2>6 · Gösterimler arasında geçiş yap</h2><p>Tanecik modeli: ${tries('micro')} · Gözlem tahmini: ${tries('macro')} · Denklem: ${tries('sym')} deneme</p>${T.predictNote(t6.macro) ? `<p class="pr-m">Gözlem tahmini: ${T.predictNote(t6.macro)}.</p>` : ''}${this.predictRubric(t6.macro)}${[['micro', 'Model'], ['macro', 'Tahmin']].map(([k, n]) => (T.gerNote(t6[k]) ? `<p class="pr-m">${n} gerekçesi: ${T.gerNote(t6[k])}.${t6[k].ger.n > 1 ? ` İlk seçtiği: “${esc(t6[k].ger.ilk)}”` : ''}</p>` : '')).join('')}
        <h2>7 · Hatalı modeli geliştir: gerekçem</h2>${d.s7 && d.s7.soru ? `<p class="pr-m"><b>Soru:</b> ${esc(d.s7.soru)}</p>` : ''}<p>${esc(d.justification || '')}</p>
        <p class="pr-m">Otomatik sözcük eşleşmesi yalnızca ipucudur; yanıtın doğruluğunu öğretmen değerlendirir.</p>
        <table class="pr-rub pr-ana"><tr><th>Ölçüt</th><th>0 — Yetersiz</th><th>1 — Kısmen yeterli</th><th>2 — Yeterli</th></tr>${T.Eval.RUBRIC.map((c, i) => `<tr><td><b>${c[0]}</b></td>${[c[1], c[2], broken.rub[i]].map((x) => `<td>☐ ${x}</td>`).join('')}</tr>`).join('')}<tr><td><b>Toplam</b></td><td colspan="3">…… / 10</td></tr></table>
        <p class="pr-m">Yalnız uzunluğa ya da biçime göre puan vermeyin; aynı anlamı taşıyan farklı ifadeleri kabul edin, her ölçütün kanıtını ayrı arayın.</p>
        ${log.length ? `<h2>Düşüncem nasıl değişti?</h2><table class="pr-rub pr-ana"><tr>${LOG_HEAD.map((x) => `<th>${x}</th>`).join('')}</tr>${log.map((x) => `<tr>${x.map((c) => `<td>${esc(c || '')}</td>`).join('')}</tr>`).join('')}</table>` : ''}
        ${oth.length ? `<p class="pr-h"><b>Diğer tepkimelerim:</b> ${oth.map((x) => x[1]).join(' · ')}</p>` : ''}
        <h2>Öz değerlendirme</h2><ul>${self}</ul>
        ${rec.reflect ? `<h2>Kendine sor</h2><p>${esc(rec.reflect)}</p>` : ''}
        <p class="pr-foot">Bu rapor öğrencinin kendi cihazında oluşturuldu. Puan değil, öğrenme sürecinin kaydıdır.</p>`;
    },
    /* Görev 2 tahmini için küçük ölçek (0/1). Seçenek yardımıyla bulunan yanıt puanlanmaz; renk verisi verilmediği için renk de puanlanmaz. */
    predictRubric(m) {
      if (!m || !(m.text || '').trim()) return '';
      const x = T.REACTIONS[m.id], solid = !x || x.obs.type === 'precipitate';
      const row = (t) => `<tr><td>${t}</td><td class="c">☐ 0 &nbsp; ☐ 1</td></tr>`;
      return `<p>Öğrencinin cümlesi: “${T.escapeHtml(m.text)}”</p>` + (m.yol === 'secenek'
        ? '<p class="pr-m"><b>Seçenek yardımıyla bulundu; bağımsız açık uçlu yanıt sayılmaz, puanlanmaz.</b></p>'
        : `<table class="pr-rub pr-ana"><tr><th>Tahmin ölçeği</th><th>Öğretmen</th></tr>${row(solid ? 'Çökelek oluşumunu belirtme' : 'Gözlenecek değişimi belirtme')}${m.ger ? '' : row('Tahmini model/denklemle ilişkilendirme')}${solid ? '<tr><td colspan="2">Renk verisi verilmediği için renk puanlanmaz.</td></tr>' : ''}</table>`);
    },
    cleanup() {
      this.closeMacro();
      clearTimeout(this._animTmr);
      if (this.rearr) { this.rearr.dispose(); this.rearr = null; }
      (this.panels || []).forEach((p) => V().removePanel(p));
      this.panels = [];
      this.busy = false;
    },
    leave() { this.cleanup(); }
  };
  T.Stage7 = Stage7;
})(window.TUY);
