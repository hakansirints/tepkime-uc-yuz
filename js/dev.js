/* ============================================================
   TEST KARTI (geçici) — ekranda sürüklenebilen küçük kart: her aşamayı farklı durumlarıyla açar.
   Kart kullanılırken ilerleme KAYDEDİLMEZ: gerçek ilerleme tarayıcıda aynen durur;
   "Testten çık" ya da sayfayı yenilemek onu geri getirir.

   KALDIRMAK: bu dosyayı ve index.html'deki "TEST MODU" satırını sil. Başka iz yoktur.
   ============================================================ */
(function () {
  'use strict';
  const T = window.TUY, U = T.U, S = T.State, h = U.h;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const R = () => S.reaction;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const frames = () => Promise.race([wait(600), new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r))))]);
  const byText = (sel, re, root) => $$(sel, root).find((e) => re.test(e.textContent));
  const type = (el, v, ev) => { el.value = v; el.dispatchEvent(new Event(ev || 'input', { bubbles: true })); };
  const deg = (v) => v.toFixed(1).replace('.', ',');
  const copy = (o) => JSON.parse(JSON.stringify(o));
  const pane = (on) => { if (T.Mobile && T.Mobile.openPane) T.Mobile.openPane('nb', on); };
  const hasEl = (sid, el) => T.SPECIES[sid].atoms.some((a) => a.el === el);
  const need = (x, msg) => { if (!x) throw new Error(msg); return x; };

  /* ---------- gerçek ilerlemeyi koru ---------- */
  let snap = null, realSave = null;
  function begin() {
    if (snap) return;
    snap = JSON.stringify(S.data); realSave = S.save;
    S.save = () => {}; // test boyunca tarayıcıya hiçbir şey yazılmaz
  }
  function exit() {
    if (!snap) return;
    closeAll();
    S.data = JSON.parse(snap); S.save = realSave; snap = null;
    resetStage1();
    T.Lab.setReaction(S.reaction || null);
    T.App.go(Math.min(S.data.stage || 1, S.data.maxStage || 1), true);
    at.i = -1; at.rx = S.data.reaction || at.rx;
    paint();
    U.toast('🧪 Testten çıktın. Gerçek ilerlemen geri geldi.');
  }
  function closeAll() {
    U.closeModal();
    if (T.Tutorial && T.Tutorial.active) T.Tutorial.end(false);
    const p = $('#intro'); if (p) p.remove();
    document.documentElement.classList.remove('intro-on');
    if ($('#temp-graph').classList.contains('big')) T.Stage1.bigGraph(false);
    $('#safe-modal').classList.add('hidden');
    if (T.Lab.thermoZoom) T.Lab.toggleThermo(false);
  }
  function resetStage1() {
    const s = T.Stage1;
    s.passed = false; s.lastText = ''; s.checkedText = null; s.unsure = 0; s.misses = 0; s.tries = 0;
    s._safePending = s._review = s._pourAfterWear = s._afterSafe = false; s.panelOpen = false;
    $('#obs-feedback').classList.add('hidden');
    $('#obs-text').value = '';
  }

  /* ---------- deneyi beklemeden ilerlet ---------- */
  function run(stop) {
    const L = T.Lab, dt = 1 / 30, audio = T.Audio, shots = [2.3, 3.1, 3.3, 6.1];
    T.Audio = new Proxy(audio, { get: (o, k) => (typeof o[k] === 'function' ? () => {} : o[k]) }); // hızlı sarmada ses çıkmasın
    try {
      for (let i = 0; i < 3000 && !stop(L); i++) {
        L._updatePour(dt);
        if (!L.pourAnim) L.added.update(dt);
        L._updateSim(dt);
        L.fixed.update(dt); L.bubbles.update(dt); L.foam.update(dt);
        L.precip.update(dt, L.sim && L.sim.started ? Math.max(0.05, 0.6 * Math.exp(-L.sim.t / 3)) : 0.1);
        L.smoke.update(dt); L.stream.update(dt);
        // "Laboratuvara göz at" kartının küçük görüntüleri
        if (shots.length && L.sim && L.sim.t >= shots[0]) { shots.shift(); if (T.PeekEv) { L.renderer.render(L.scene, L.camera); T.PeekEv.afterRender(); } }
      }
    } finally { T.Audio = audio; }
    L.wake(1.5);
  }
  function wear() { T.Lab.wearSafety(true); T.Stage1._safePending = false; $('#safe-modal').classList.add('hidden'); T.Stage1.syncSafety(); }
  function pourTo(stop) {
    const L = T.Lab, guard = L.beforePour;
    if (L.state !== 'ready') { L.setReaction(R0()); wear(); }
    L.beforePour = null; // durumu kart kurdu: sitenin ön denetimi (gözlük, ilk sıcaklık) yeniden sorulmaz
    try { need(L.pour(), 'Deney başlatılamadı (' + L.state + ')'); } finally { L.beforePour = guard; }
    run(stop);
  }
  const isDone = (L) => L.state === 'done';

  /* ---------- n. aşamayı, öncekiler doğru çözülmüş olarak kur ---------- */
  async function open(n) {
    begin(); closeAll();
    const r = T.REACTIONS[at.rx], L = T.Lab;
    const labOk = n > 1 && L.reaction === r && L.state === 'done';
    S.reset();
    const d = S.data;
    d.reaction = r.id; d.maxStage = n;
    d.models = {};
    if (n > 4) d.models[r.id] = { first: copy({ before: r.before, after: r.after }), fail: [], n: 1, pass: 1 };
    for (let k = 1; k < n; k++) d.done[k] = true;
    if (n > 1) {
      d.tFirst = '22,0'; d.tLast = deg(r.obs.temp || 22); d.obsTries = 1;
      d.observation = r.okText + ' ' + T.Eval.tempSentence(r);
      if (n > 2) d.model = { before: Object.assign({}, r.before), after: Object.assign({}, r.after) };
      if (n > 3) d.trackLog = r.track.map(() => true);
      if (n > 4) d.testRuns = 1;
      if (n > 6) ['micro', 'macro', 'sym'].forEach((k) => { d.tasks6[k] = { id: '', tries: 1, ok: true }; });
      if (n > 6) Object.assign(d.tasks6.macro, { yz: 1, yol: 'kendi', text: 'Bir katı oluşur, çünkü denklemde (k) yazıyor.' });
    }
    resetStage1();
    if (!labOk) {
      L.setReaction(r);
      if (n > 1) { L.wearSafety(true); T.Stage1._safePending = false; pourTo(isDone); }
    }
    T.App.go(n, true);
    if (n === 1) { pane(false); L.setView('close'); }
    await wait(60);
  }

  /* ---------- 1. aşama ---------- */
  const fill = () => { $('#nt-val').value = deg(T.Lab.thermo.temp); }; // doğru değer hazır gelir: Kaydet'e basınca ilerler
  const s1 = {
    async measured() { await open(1); wear(); S.data.tFirst = '22,0'; T.Stage1.refresh(); },
    async ended() { await s1.measured(); pourTo(isDone); pane(true); },
    async write() { await s1.ended(); S.data.tLast = deg(T.Lab.thermo.temp); T.Stage1.refresh(); pane(true); },
    async send(...texts) {
      await s1.write();
      for (const t of texts) { type($('#obs-text'), t); T.Stage1.setMainButton(); T.Stage1.onMainButton(); }
    },
    right() { return s1.send(R0().okText + ' ' + T.Eval.tempSentence(R0())); }
  };
  const R0 = () => T.REACTIONS[at.rx];

  /* ---------- model örnekleri ---------- */
  function setModel(before, after) { S.data.model = { before: Object.assign({}, before), after: Object.assign({}, after) }; }
  function missingOne(r) { // sonrasında bir tanecik eksik
    const a = Object.assign({}, r.after), k = Object.keys(a)[0];
    if (a[k] > 1) a[k]--; else if (Object.keys(a).length > 1) delete a[k]; else a[k]++;
    return a;
  }
  function hclModel() { // H⁺ ve Cl⁻ yerine HCl molekülü: atom ve yük korunur ama model yanlıştır
    const b = Object.assign({}, R0().before), n = Math.min(b['H+'] || 0, b['Cl-'] || 0);
    need(n && R0().pool.includes('HCl'), 'Bu deneyde HCl kartı yok');
    ['H+', 'Cl-'].forEach((k) => { b[k] -= n; if (!b[k]) delete b[k]; }); b.HCl = n;
    return b;
  }
  function without(o, el, spare) { // içinde bu atom olan tanecikler çıkarılmış
    const a = {}; Object.keys(o).forEach((k) => { if (!hasEl(k, el)) a[k] = o[k]; });
    if (!Object.keys(a).length) { const x = Object.keys(spare).find((k) => !hasEl(k, el)); a[x || 'H2O'] = 1; }
    return a;
  }
  const skip = (A) => { A.seek(1); A.playing = false; const f = A._onDone; A._onDone = null; if (f) f(); };

  /* ---------- 3. aşama ---------- */
  const s3 = {
    async task(i) { await open(3); const st = T.Stage3; for (let k = 0; k < i; k++) { s3.solve(); st.finishTask(true); } return st; },
    mark(st) { const t = st.tasks[st.ti]; st.pickBefore({ group: need(st.bGroups.find((g) => g.userData.sid === t.from) || st.bGroups.find((g) => hasEl(g.userData.sid, t.el)), 'Atom bulunamadı') }); },
    watch(st) { st.play(); type(st.slider, 1000); },
    pick(st, ok) {
      const t = st.mapInfo.afterIndex, sid = st.aIds[t];
      st.pickAfter({ group: need(ok ? st.aGroups[t] : st.aGroups.find((g) => g.userData.sid !== sid), 'Bu deneyde seçilecek başka tanecik yok') });
    },
    solve() { const st = T.Stage3; s3.mark(st); s3.watch(st); s3.pick(st, true); }
  };

  /* ---------- 4. aşama ---------- */
  const twice = (o) => { const a = {}; Object.keys(o).forEach((k) => { a[k] = o[k] * 2; }); return a; };
  async function test4(after, before) { await open(4); setModel(before || R0().before, after); T.Stage4.showRun(); T.Stage4.run(); skip(T.Stage4.rearr); }

  /* ---------- 5. aşama ---------- */
  const s5 = {
    async why(ok) { await s5.answer(true); const W = T.Stage5.why5(R0()), t = W.o.find((o) => !o[1] === ok)[0]; need($$('.s5-why .opt', T.Stage5.quizEl).find((b) => b.textContent === t), 'Gerekçe yok').click(); },
    async terms(part) { await open(5); const e = T.Stage5.termEls, k = Object.keys(e); k.slice(0, part ? Math.max(1, k.length >> 1) : k.length).forEach((x) => e[x].click()); },
    async answer(ok, n) {
      await s5.terms();
      const lbl = T.speciesLabel(R0().quiz.ans), all = $$('.opt', T.Stage5.quizEl);
      for (let i = 0; i < (n || 1); i++) need(all.find((b) => (b.textContent === lbl) === ok), 'Seçenek yok').click();
    }
  };

  /* ---------- 6. aşama ---------- */
  const K6 = ['micro', 'macro', 'sym'];
  const s6 = {
    async at(i) {
      await open(6);
      const st = T.Stage6;
      for (let k = 0; k < i; k++) S.data.tasks6[K6[k]] = { id: st.rx[k].id, tries: 1, ok: true };
      st.show(i); return st;
    },
    async work(i) { const st = await s6.at(i); st.openWork(i); await wait(60); return st; },
    ions(st, crystal) {
      const cr = Object.keys(st.r.after).find((k) => T.SPECIES[k].kind === 'crystal');
      for (let c = 0; c < st.r.after[cr]; c++) {
        T.SPECIES[cr].comps.forEach(([sid]) => need($$('.s6w-pc').find((e) => e.title.indexOf(T.SPECIES[sid].name + ' —') === 0), 'İyon düğmesi yok').click());
        if (crystal) byText('button', /Kristal yap/, st.mainEl).click();
      }
    },
    why(ok) { need($$('.s6-mqo .opt').find((b) => /suda çözünür/.test(b.textContent) === ok), 'Neden sorusu yok').click(); },
    check(st) { need(byText('button', /ontrol et/, st.mainEl), 'Kontrol düğmesi yok').click(); },
    guess(st, t) { type($('.s6-ta', st.area), t); s6.check(st); },
    bozEq(st, hal, sel) { // hal: bozulacak ürünün hâli
      const i = T.eqTerms(st.r).filter((t) => !t.cat).findIndex((t) => t.side === 'p' && t.s === hal), e = $(sel, $$('.eq-fill .term', st.area)[i]);
      type(e, sel === '.coef' ? (e.value === '1' ? '2' : '1') : 'suda', 'change');
    },
    eq(st) {
      const el = $$('.eq-fill .term', st.area);
      T.eqTerms(st.r).filter((t) => !t.cat).forEach((t, j) => { type($('.coef', el[j]), String(t.c), 'change'); type($('.state', el[j]), t.s, 'change'); });
    }
  };

  /* ---------- 7. aşama ---------- */
  const s7 = {
    async inspect(sus) {
      await open(7);
      const st = T.Stage7;
      if (sus) { const k = [...st.errKeys()][0] || 'before:' + Object.keys(st.broken.before)[0]; S.data.s7.sus = [k + ':1']; st.showFix(); }
      return st;
    },
    async fix() { const st = await s7.inspect(); Object.assign(S.data.s7, { phase: 'fix', checked: true }); st.showFix(); return st; },
    go(st) { st.run(); skip(st.rearr); },
    async explain(text, n) {
      const st = await s7.inspect();
      Object.assign(S.data.s7, { phase: 'fix', checked: true, fixed: true, model: copy({ before: st.r.before, after: st.r.after }) });
      st.showJustify();
      if (text) { type($('.justify-box'), text); byText('#ws-body button', /Yanıtımı gönder/).click(); const b = n && $$('#ws-body button').find((x) => /Böyle gönder/.test(x.textContent)); if (b) b.click(); }
      return st;
    }
  };
  const ANSWER = 'Arkadaşımın modelinde tanecikler doğru gösterilmemişti. Kuvvetli elektrolitleri ayrı iyonlar olarak gösterdim. ' +
    'Atom türleri ve atom sayıları korunur; atomlar yeniden düzenlenir.';
  const GENEL = 'Bir kimyasal tepkimede toplam kütle korunur. Atom türü ve sayısı korunur. İyonik bileşikler suda iyonlarına ayrılır.';
  const CONTRA = 'Bence tepkime sırasında bazı atomlar yok olur ve yerine yeni atomlar oluşur. Bu yüzden arkadaşımın modelindeki atom sayılarının farklı olması çok normaldir.';

  /* ---------- durum listeleri: [ad, işlem] · yalnız metin = ara başlık ---------- */
  const LIST = {
    1: [
      ['Güvenlik adımı', () => open(1)],
      ['Güvenlik kartı açık', async () => { await open(1); T.Stage1.wear(); }],
      ['İlk sıcaklık isteniyor', async () => { await open(1); wear(); pane(true); fill(); }],
      ['Aktarmaya hazır', () => s1.measured()],
      ['Tepkime sürüyor', async () => { await s1.measured(); pourTo((L) => L.sim && L.state === 'reacting' && L.sim.t > 3); }],
      ['Deney sürerken not', async () => { await s1.measured(); pourTo((L) => L.sim && L.state === 'reacting' && L.sim.t > 3); pane(true); type($('#obs-text'), 'İlk notum: karışımı izliyorum.'); }],
      ['Son sıcaklık isteniyor', async () => { await s1.ended(); fill(); }],
      ['Gözlem yazılacak', () => s1.write()],
      ['Yanlış gözlem', () => s1.send('Hiçbir değişim olmadı, sıcaklık değişmedi.')],
      ['Eksik gözlem', () => s1.send(R0().obs.type === 'heat' ? 'Karışım berrak kaldı.' : T.Eval.tempSentence(R0()))],
      ['Anlaşılmadı: öğretmene bırak', () => s1.send('Bugün hava çok güzeldi.', 'Okuldan sonra eve gittim.')],
      ['Doğru gözlem', () => s1.right()],
      ['Model koşulları açık', async () => { await s1.right(); $('#nt-note details').open = true; }],
      ['Büyük grafik', async () => { await s1.right(); pane(false); T.Stage1.bigGraph(true); }],
      'Bilerek yanlış yazılanlar (İleri bunları atlar)',
      ['Hata: ilk sıcaklığa 30 yazıldı', async () => { await open(1); wear(); pane(true); $('#nt-val').value = '30'; T.Stage1.saveTemp(); }, 'Aktarmaya hazır'],
      ['Hata: ters yazılmış sıcaklık', () => { const r = R0(), t = r.obs.temp || 22, d = t - 22; need(Math.abs(d) > 0.05, 'Bu deneyde sıcaklık değişmiyor'); return s1.send(r.okText + ' Sıcaklık ' + deg(t) + ' °C’den 22,0 °C’ye ' + (d > 0 ? 'yükseldi.' : 'düştü.')); }, 'Doğru gözlem']
    ],
    2: [
      ['Boş model', () => open(2)],
      ['İlk ipucu açık', async () => { await open(2); const b = T.Stage2.builder; b.hintLevel.before = 1; b.hintOpen = { before: 0, after: -1 }; b._renderHints(); b._showHint(); }],
      ['Yarım (yalnız öncesi)', async () => { await open(2); setModel(R0().before, {}); T.App.go(2, true); }],
      ['Hatalı model (tanecik eksik)', async () => { await open(2); setModel(R0().before, missingOne(R0())); T.App.go(2, true); }],
      ['Doğru model', async () => { await open(2); setModel(R0().before, R0().after); T.App.go(2, true); }],
      ['HCl’li taslak (korunuyor, yanlış)', async () => { const m = hclModel(); await open(2); setModel(m, R0().after); T.App.go(2, true); }],
      ['Doğrulanmış modele dönüş', async () => { await open(5); T.App.go(2, true); }],
      ['Doğrulandıktan sonra değişti', async () => { await open(5); setModel(R0().before, missingOne(R0())); T.App.go(2, true); }],
      ['Canlandırma bitti', async () => { await open(2); setModel(R0().before, R0().after); T.App.go(2, true); await wait(60); const b = T.Stage2.builder; b.playMid(); await wait(60); skip(b.rearr); }],
      ['Model hakkında açık', async () => { await open(2); need(T.notes, 'Not yok').open(); }]
    ],
    3: [
      ['Görev 1 başı', () => s3.task(0)],
      ['Yanlış taneciğe dokundu', async () => { const st = await s3.task(0), t = st.tasks[0]; st.pickBefore({ group: need(st.bGroups.find((g) => !hasEl(g.userData.sid, t.el)), 'Bu deneyde her tanecikte bu atom var') }); }],
      ['Atom işaretlendi', async () => s3.mark(await s3.task(0))],
      ['İzlendi, atomu bul', async () => { const st = await s3.task(0); s3.mark(st); s3.watch(st); }],
      ['Yanlış tanecik seçti', async () => { const st = await s3.task(0); s3.mark(st); s3.watch(st); s3.pick(st, false); }],
      ['Doğru tanecik', async () => { await s3.task(0); s3.solve(); }],
      ['Son görev başı', () => s3.task(R0().track.length - 1)],
      ['Son görev, doğru tanecik', async () => { await s3.task(R0().track.length - 1); s3.solve(); }],
      ['Aşama bitti', async () => { const st = await s3.task(R0().track.length - 1); s3.solve(); st.finishTask(true); }],
      ['Doğrulanmış modelle (uyarı yok)', async () => { await open(5); T.App.go(3, true); }],
      ['Model hakkında açık', async () => { await open(3); need(T.notes, 'Not yok').open(); }],
      'Hatalı modelle gelince',
      ['Seyirci iyon taslakta katıya geçmiş', async () => {
        const i = R0().track.findIndex((t) => t.spectator), t = need(R0().track[i], 'Bu deneyde seyirci iyon görevi yok');
        const k = need(R0().pool.find((id) => T.SPECIES[id].kind === 'crystal' && T.SPECIES[id].comps.some((c) => c[0] === t.from)), 'Bu deneyde bu iyonun katı kartı yok');
        const a = {}; Object.keys(R0().after).forEach((id) => { if (!T.SPECIES[k].comps.some((c) => c[0] === id)) a[id] = R0().after[id]; }); a[k] = 1;
        await open(3); setModel(R0().before, a); T.App.go(3, true); await wait(60);
        for (let n = 0; n < i; n++) { s3.solve(); T.Stage3.finishTask(true); } s3.solve();
      }],
      ['Modelde bu atom yok', async () => { await open(3); setModel(without(R0().before, R0().track[0].el, R0().after), R0().after); T.App.go(3, true); }],
      ['Atom kayboldu', async () => { await open(3); setModel(R0().before, without(R0().after, R0().track[0].el, R0().before)); T.App.go(3, true); await wait(60); s3.mark(T.Stage3); s3.watch(T.Stage3); }]
    ],
    4: [
      ['Henüz sınanmadı', () => open(4)],
      ['Canlandırma oynuyor', async () => { await open(4); T.Stage4.run(); }],
      ['Hatalı: tanecik eksik', () => test4(missingOne(R0()))],
      ['Hatalı: tepkime olmamış', () => test4(R0().before)],
      ['Model eksik (sonrası boş)', () => test4({})],
      ['Modeli düzenleme ekranı', async () => { await test4(missingOne(R0())); T.Stage4.showEdit(); }],
      ['Hatalı: tür doğru, oran uyumsuz', () => test4(R0().after, twice(R0().before))],
      ['Hatalı: HCl molekülü', () => test4(R0().after, hclModel())],
      ['Hatalı: çözünen tuz kristal', () => {
        const r = R0(), C = T.SPECIES, k = need(r.pool.find((id) => C[id].soluble && C[id].comps.every((c) => r.after[c[0]])), 'Bu deneyde çözünen tuz kristali kartı yok');
        const a = Object.assign({}, r.after), n = Math.min(...C[k].comps.map((c) => Math.floor(a[c[0]] / C[k].comps.filter((x) => x[0] === c[0]).length)));
        C[k].comps.forEach((c) => { a[c[0]] -= n; if (!a[c[0]]) delete a[c[0]]; }); a[k] = n;
        return test4(a);
      }],
      ['Doğru model', () => test4(R0().after)],
      ['Doğru model, 2 katı', () => test4(twice(R0().after), twice(R0().before))],
      ['Model hakkında açık', async () => { await open(4); need(T.notes, 'Not yok').open(); }],
      ['Doğrulandıktan sonra değişti', async () => { await open(5); setModel(R0().before, missingOne(R0())); T.App.go(4, true); }]
    ],
    5: [
      ['Başlangıç', () => open(5)],
      ['Terimlerin yarısı', () => s5.terms(true)],
      ['Soru çıktı', () => s5.terms()],
      ['Yanlış yanıt', () => s5.answer(false)],
      ['İki kez yanlış (Bana göster)', () => s5.answer(false, 2)],
      ['Doğru yanıt', () => s5.answer(true)],
      ['Gerekçe yanlış', () => s5.why(false)],
      ['Gerekçe doğru', () => s5.why(true)],
      ['Model hakkında açık', async () => { await open(5); need(T.notes, 'Not yok').open(); }]
    ],
    6: [
      'Görev 1 · tanecik modeli',
      ['Görev kartı', () => s6.at(0)],
      ['Verilenleri inceleme', async () => (await s6.at(0)).start()],
      ['Model boş', () => s6.work(0)],
      ['Yanlış (boş kontrol)', async () => s6.check(await s6.work(0))],
      ['Kristal yapılmadı', async () => { const st = await s6.work(0); s6.ions(st, false); s6.check(st); }],
      ['Kristal yapıldı', async () => s6.ions(await s6.work(0), true)],
      ['Neden sorusu', async () => { const st = await s6.work(0); s6.ions(st, true); s6.check(st); }],
      ['Neden yanlış', async () => { const st = await s6.work(0); s6.ions(st, true); s6.check(st); s6.why(false); }],
      ['Doğru', async () => { const st = await s6.work(0); s6.ions(st, true); s6.check(st); s6.why(true); }],
      'Görev 2 · gözlem tahmini',
      ['Görev kartı', () => s6.at(1)],
      ['Verilenleri inceleme', async () => (await s6.at(1)).start()],
      ['Tahmin boş', () => s6.work(1)],
      ['Yanlış tahmin', async () => s6.guess(await s6.work(1), 'Karışımda gaz kabarcıkları oluşur.')],
      ['İki kez yanlış (seçenekler)', async () => { const st = await s6.work(1); s6.guess(st, 'Karışımda gaz kabarcıkları oluşur.'); s6.guess(st, 'Hiçbir değişim olmaz kapta.'); }],
      ['Aynı cümle yeniden gönderildi', async () => { const st = await s6.work(1); s6.guess(st, 'Karışımda gaz kabarcıkları oluşur.'); s6.check(st); }],
      ['Seçenekler açık', async () => { const st = await s6.work(1); s6.guess(st, 'Karışımda gaz kabarcıkları oluşur.'); s6.guess(st, 'Hiçbir değişim olmaz kapta.'); need(byText('button', /Seçeneklerden/, st.area), 'Seçenek düğmesi yok').click(); }],
      ['Renk yazılmamış (Katı oluşur.)', async () => s6.guess(await s6.work(1), 'Katı oluşur.')],
      ['Farklı renk yazılmış', async () => s6.guess(await s6.work(1), 'Kırmızı bir çökelek dibe çöker.')],
      ['Doğru', async () => { const st = await s6.work(1); s6.guess(st, T.macroSentence(st.r)); }],
      'Görev 3 · denklem',
      ['Görev kartı', () => s6.at(2)],
      ['Verilenleri inceleme', async () => (await s6.at(2)).start()],
      ['Denklem boş', () => s6.work(2)],
      ['Yanlış denklem (hâller boş)', async () => s6.check(await s6.work(2))],
      ['Yanlış: katsayıların hepsi 1', async () => { const st = await s6.work(2); s6.eq(st); $$('.eq-fill .coef', st.area).forEach((e) => type(e, '1', 'change')); s6.check(st); }],
      ['Yanlış: yalnız HCl katsayısı', async () => { const st = await s6.work(2); s6.eq(st); type($$('.eq-fill .coef', st.area)[1], '1', 'change'); s6.check(st); }],
      ['Yanlış: tuz katsayısı iki kez', async () => { const st = await s6.work(2); s6.eq(st); s6.bozEq(st, 'suda', '.coef'); s6.check(st); s6.check(st); }],
      ['Yanlış: su (suda)', async () => { const st = await s6.work(2); s6.eq(st); s6.bozEq(st, 's', '.state'); s6.check(st); }],
      ['Doğru (aşama bitti)', async () => { const st = await s6.work(2); s6.eq(st); s6.check(st); }],
      ['Model hakkında açık', async () => { await s6.work(0); need(T.notes, 'Not yok').open(); }]
    ],
    7: [
      ['Hatalı modeli inceleme', () => s7.inspect()],
      ['Deneyi izle penceresi', async () => { const st = await s7.inspect(); st.openMacro($('.s7-mac')); }],
      ['Şüpheli işaretlendi', () => s7.inspect(true)],
      ['Kontrol sonucu', async () => s7.go(await s7.inspect(true))],
      ['Modeli geliştirme', () => s7.fix()],
      ['Düzeltme hâlâ yanlış', async () => s7.go(await s7.fix())],
      ['Düzeltme doğru', async () => { const st = await s7.fix(); st.setModel({ before: st.r.before, after: st.r.after }); s7.go(st); }],
      ['Açıklama boş', () => s7.explain()],
      ['Çok kısa yanıt', () => s7.explain('Atomlar korunur.')],
      ['Çelişkili yanıt uyarısı', () => s7.explain(CONTRA)],
      ['Yönlendirici sorular', () => s7.explain(GENEL)],
    ['Yanıt gönderildi', () => s7.explain(ANSWER, 2)],
      ['Öğrenme özeti', async () => { const st = await s7.explain(ANSWER, 2); st.showSummary(); }],
      ['Öğrenme özeti: modelini düzeltmiş', async () => {
        const st = await s7.explain(ANSWER, 2), M = S.data.models, r = R0(), a = missingOne(r);
        let b = r.before; try { b = hclModel(); } catch (e) { /* bu deneyde HCl kartı yok */ }
        const ilk = { before: b, after: b === r.before ? a : r.after };
        M[r.id] = { first: copy(ilk), fail: T.Eval.checkModel(ilk, { before: r.before, after: r.after }).criteria.filter((c) => !c.pass).map((c) => c.key), n: 2, pass: 2 };
        S.data.testRuns = 2;
        T.REACTION_LIST.filter((x) => x.id !== r.id).slice(0, 2).forEach((x, i) => { M[x.id] = { first: { before: x.before, after: x.after }, fail: i ? ['rep', 'species'] : [], n: 1 + i, pass: 1 + i }; });
        st.showSummary(); $('.fin-log').open = true;
      }],
      ['Öğrenme özeti: tahmin ipucuyla', async () => { const st = await s7.explain(ANSWER, 2); S.data.tasks6.macro = { id: '', tries: 2, ok: true, yz: 2, yol: 'ipucu', text: 'Bir katı oluşur.' }; st.showSummary(); }],
      ['Öğrenme özeti: tahmin seçeneklerle', async () => { const st = await s7.explain(ANSWER, 2); S.data.tasks6.macro = { id: '', tries: 4, ok: true, yz: 2, sc: 2, gor: true, yol: 'secenek', text: 'Karışımın rengi değişir.' }; st.showSummary(); }],
      ['Model hakkında açık', async () => { await s7.inspect(); need(T.notes, 'Not yok').open(); }]
    ]
  };
  const states = (n) => LIST[n].filter(Array.isArray);

  /* ---------- kart ---------- */
  const PREF = 'tuy-test-kart';
  let pref = {}; try { pref = JSON.parse(localStorage.getItem(PREF)) || {}; } catch (e) { /* yok */ }
  const savePref = () => { try { localStorage.setItem(PREF, JSON.stringify(pref)); } catch (e) { /* yok */ } };
  const at = { n: 1, i: -1, rx: null };
  let busy = false, card, els = {};

  document.head.appendChild(h('style', { text: `
    #tk { position: fixed; z-index: 390; width: 236px; max-height: calc(100vh - 16px); max-height: calc(100dvh - 16px); display: flex; flex-direction: column; gap: 6px; padding: 8px;
      border-radius: 16px; background: #fff; color: #111; border: 1.5px solid #ea580c; box-shadow: 0 10px 30px rgba(0,0,0,.28); font-size: 12.5px; }
    #tk.busy { cursor: progress; } #tk.busy button { pointer-events: none; }
    #tk button { font: inherit; color: inherit; border: 0; background: rgba(127,127,127,.14); border-radius: 9px; min-height: 30px; padding: 4px 8px; cursor: pointer; }
    #tk button:hover { background: rgba(127,127,127,.26); }
    #tk button:focus-visible, #tk select:focus-visible { outline: 2px solid #ea580c; outline-offset: 1px; }
    #tk .tk-h { display: flex; align-items: center; gap: 6px; cursor: move; touch-action: none; user-select: none; -webkit-user-select: none; flex: none; }
    #tk .tk-h b { flex: 1; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    #tk .tk-h button { flex: none; min-width: 34px; }
    #tk select { font: inherit; width: 100%; min-height: 32px; border-radius: 9px; border: 1px solid rgba(127,127,127,.4); background: inherit; color: inherit; padding: 2px 6px; flex: none; }
    #tk .tk-st { display: grid; grid-template-columns: repeat(8, 1fr); gap: 3px; flex: none; }
    #tk .tk-st button { padding: 0; font-weight: 700; }
    #tk .tk-l { overflow-y: auto; overscroll-behavior: contain; min-height: 40px; max-height: 232px; display: flex; flex-direction: column; gap: 3px; }
    #tk .tk-l button { text-align: left; flex: none; }
    #tk .tk-l small { flex: none; padding: 5px 4px 0; font-size: 11px; font-weight: 700; opacity: .75; }
    #tk button.on, #tk button.on:hover { background: #c2410c; color: #fff; }
    #tk .tk-f { display: grid; grid-template-columns: 1fr 1fr; gap: 5px; flex: none; }
    #tk .tk-f .tk-x { color: #c2410c; font-weight: 700; }
    [data-theme="dark"] #tk { background: #1b2130; color: #f1f5f9; }
    [data-theme="dark"] #tk .tk-f .tk-x { color: #fdba74; }
    #tk .tk-m { display: none; }
    #tk.min { width: auto; padding: 4px; border-radius: 14px; }
    #tk.min > :not(.tk-h) { display: none; }
    #tk.min .tk-m { display: block; }
    #tk.min .tk-h b { flex: none; min-width: 44px; text-align: center; }
    @media (pointer: coarse) { #tk.min .tk-h button { min-width: 40px; min-height: 40px; } }
    @media print { #tk { display: none; } }` }));

  function place() {
    const w = card.offsetWidth, k = card.offsetHeight;
    const x = pref.x == null ? 10 : pref.x, y = pref.y == null ? innerHeight : pref.y;
    card.style.left = U.clamp(x, 6, Math.max(6, innerWidth - w - 6)) + 'px';
    card.style.top = U.clamp(y, 6, Math.max(6, innerHeight - k - 6)) + 'px';
  }
  function setMin(on) { pref.min = on; savePref(); paint(); }
  function paint() {
    const L = states(at.n), name = at.i >= 0 ? L[at.i][0] : '';
    card.classList.toggle('min', !!pref.min);
    card.classList.toggle('busy', busy);
    els.title.textContent = pref.min ? at.n + ' · ' + (at.i >= 0 ? at.i + 1 : '–') + '/' + L.length : '🧪 Test · Aşama ' + at.n;
    els.title.title = name || 'Sürükleyerek taşı';
    els.fold.textContent = pref.min ? '🧪' : '–';
    els.fold.title = pref.min ? 'Test kartını aç' : 'Kartı küçült';
    els.fold.setAttribute('aria-label', els.fold.title);
    els.rx.value = at.rx || '';
    $$('button', els.stages).forEach((b, i) => b.classList.toggle('on', i === at.n));
    if (els.list.dataset.n !== String(at.n)) {
      els.list.dataset.n = at.n; els.list.innerHTML = '';
      let i = 0;
      LIST[at.n].forEach((x) => {
        if (!Array.isArray(x)) { els.list.appendChild(h('small', { text: x })); return; }
        const k = i++;
        els.list.appendChild(h('button', { type: 'button', text: x[0], onclick: () => go(at.n, k) }));
      });
    }
    $$('button', els.list).forEach((b, i) => {
      b.classList.toggle('on', i === at.i);
      if (i === at.i) els.list.scrollTop = b.offsetTop - els.list.offsetTop - els.list.clientHeight / 2 + 15;
    });
    els.exit.hidden = !snap;
    place();
  }
  async function go(n, i) {
    if (busy) return false;
    busy = true; at.n = n; at.i = i; paint();
    let ok = true;
    try { await states(n)[i][1](); await frames(); } // sahne bir kare çizilsin: hızlı geçişte önceki aşama yarım kalmasın
    catch (e) { ok = false; console.warn('[test kartı]', e); U.toast('🧪 ' + U.h('i', { text: e.message }).innerHTML + '.'); }
    finally { busy = false; paint(); }
    return ok;
  }
  function step(d) {
    let n = at.n, i = at.i + d;
    if (at.i < 0) i = 0;
    // üçüncü öğe: bilerek yanlış durumdan sonra dönülecek doğru durum
    const back = d > 0 && at.i >= 0 && states(n)[at.i][2];
    if (back) { go(n, states(n).findIndex((x) => x[0] === back)); return; }
    const len = (k) => states(k).filter((x) => !x[2]).length;
    if (i < 0) { if (n === 1) return; n--; i = len(n) - 1; }
    if (d > 0 && i >= len(n)) { if (n === 7) { U.toast('🧪 Son duruma geldin.'); return; } n++; i = 0; }
    go(n, i);
  }
  function drag(e) {
    if (e.button || e.target.closest('button') && !pref.min) return;
    const r = card.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top, x0 = e.clientX, y0 = e.clientY;
    let moved = false;
    const mv = (ev) => {
      if (ev.pointerId !== e.pointerId) return;
      if (!moved && Math.hypot(ev.clientX - x0, ev.clientY - y0) < 6) return;
      moved = true; pref.x = ev.clientX - dx; pref.y = ev.clientY - dy; place();
    };
    const up = () => {
      removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up);
      if (!moved) return;
      const b = card.getBoundingClientRect(); pref.x = b.left; pref.y = b.top; savePref();
      // sürükleme düğmenin üstünde bittiyse tıklama sayılmasın
      const eat = (ev) => { ev.stopPropagation(); ev.preventDefault(); };
      card.addEventListener('click', eat, { capture: true, once: true });
      setTimeout(() => card.removeEventListener('click', eat, true), 0);
    };
    addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  }
  function mount() {
    at.rx = S.data.reaction || T.REACTION_LIST[0].id;
    at.n = T.App.current || 1;
    if (pref.min == null) pref.min = innerWidth < 900 || innerHeight < 500; // telefonda küçük başlar
    const B = (text, title, fn, cls) => h('button' + (cls || ''), { type: 'button', text, title, 'aria-label': title, onclick: fn });
    els.title = h('b'); els.fold = B('–', '', () => setMin(!pref.min));
    const head = h('div.tk-h', null, els.fold, B('◀', 'Önceki durum', () => step(-1), '.tk-m'), els.title, B('▶', 'Sonraki durum', () => step(1), '.tk-m'));
    els.rx = h('select', { 'aria-label': 'Deney' }, ...T.REACTION_LIST.map((r) => h('option', { value: r.id, text: String(r.no).padStart(2, '0') + ' · ' + r.name })));
    els.rx.addEventListener('change', () => { at.rx = els.rx.value; go(at.n, Math.max(0, at.i)); });
    els.stages = h('div.tk-st', null, B('🏠', 'Giriş sayfası', () => { if (!busy && !$('#intro')) T.App.home(); }),
      ...S.STAGES.map((s) => B(String(s.n), s.n + '. aşama: ' + s.short, () => go(s.n, 0))));
    els.list = h('div.tk-l');
    els.iki = B(T.Iki.on ? '3B’ye geç' : '2B’ye geç', '2B / 3B görünüm (yalnız inceleme için)', () => { if (!busy) T.Iki.sec(!T.Iki.on); });
    els.exit = B('Testten çık', 'Gerçek ilerlemene dön', () => { if (!busy) exit(); }, '.tk-x');
    card = h('div', { id: 'tk', role: 'region', 'aria-label': 'Test kartı' }, head, els.rx, els.stages, els.list,
      h('div.tk-f', null, B('◀ Geri', 'Önceki durum', () => step(-1)), B('İleri ▶', 'Sonraki durum', () => step(1)), els.iki, els.exit));
    head.addEventListener('pointerdown', drag);
    document.body.appendChild(card);
    addEventListener('resize', place);
    // aşama sitenin kendi düğmeleriyle değişirse kart da onu gösterir
    setInterval(() => {
      if (busy) return;
      const n = T.App.current || 1, rx = S.data.reaction || at.rx;
      if (n !== at.n || rx !== at.rx) { at.n = n; at.rx = rx; at.i = -1; paint(); }
    }, 400);
    paint();
    // test sırasında 2B/3B görünüm değiştiyse aynı test durumuna dön (düz yenilemede gerçek ilerleme gelir)
    let j = null;
    try { j = JSON.parse(sessionStorage.getItem('tuy-tk-don')); sessionStorage.removeItem('tuy-tk-don'); } catch (e) { /* */ }
    if (j && j.iki !== T.Iki.on) { at.rx = j.rx; setTimeout(async () => { if (j.n === 2) await go(j.n, j.i); go(j.n, j.i); }, 300); }
    addEventListener('pagehide', () => { if (snap) try { sessionStorage.setItem('tuy-tk-don', JSON.stringify({ rx: at.rx, n: at.n, i: Math.max(0, at.i), iki: T.Iki.on })); } catch (e) { /* */ } });
  }
  // site yüklenip ilk aşama açılınca kart gelir
  const boot = setInterval(() => { if (T.App && T.App.current && T.Lab.ready !== false) { clearInterval(boot); mount(); } }, 200);
  T.TestKart = { go, states, at, exit, set(rx) { at.rx = rx; } };
})();
