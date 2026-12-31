/* AŞAMA REHBERİ — her aşamanın kendi kısa rehberi (3–6 adım).
   Öğrenci bir aşamaya ilk kez girince tanıtım kartı açılır (Başla / Kendim keşfederim);
   rehber öğrencinin KENDİ tepkimesinde, gerçek ekranda çalışır ve cevap vermez.
   İş adımları tek satırlık hap, anlatım adımları kart olarak görünür; iş yapılınca hap kendiliğinden ilerler.
   Aşama adının yanındaki ? menüsü (ve ⚙ › Rehber): bu aşamayı yeniden anlat · tüm aşamaların özeti · kendiliğinden açılsın mı. */
(function (T) {
  'use strict';
  const U = T.U, h = U.h, S = T.State;

  const $ = (sel, root) => (root || document).querySelector(sel);
  const NAME = (n) => T.State.STAGES[n - 1].short;   // aşama adı: state.js
  const byText = (sel, re, root) => Array.from((root || document).querySelectorAll(sel)).find((e) => re.test(e.textContent) && e.offsetParent);
  function safe(fn) { try { return fn(); } catch (e) { return null; } }
  const cur = () => T.App.current;
  const S2 = () => T.Stage2, S3 = () => T.Stage3, S4 = () => T.Stage4, S5 = () => T.Stage5, S6 = () => T.Stage6, S7 = () => T.Stage7;
  const d = () => S.data;
  /** ekranda görünür mü */
  const vis = (el) => {
    if (!el || !el.isConnected) return false;
    const r = el.getBoundingClientRect();
    return r.width > 2 && r.height > 2 && getComputedStyle(el).visibility !== 'hidden';
  };
  /** sırayla dene, görünen ilk öğeyi döndür; hiçbiri görünmüyorsa (telefonda kapalı sekme) o sekmenin düğmesi */
  const first = (...fns) => () => {
    let tab = null;
    for (const f of fns) {
      const el = safe(f);
      if (vis(el)) return el;
      if (!tab && el && T.Mobile && T.Mobile.tabFor) { const b = T.Mobile.tabFor(el); if (vis(b)) tab = b; }
    }
    return tab;
  };
  const hasAny = (m) => !!m && Object.keys(m).some((k) => m[k] > 0);

  /* ---------------------------------------------------------------
     REHBERLER
     short: tanıtım kartındaki liste · key: anahtar cümle (hap / kartın ilk satırı) · text: ayrıntı (ⓘ)
     target(): vurgulanan öğe · check(): iş yapıldı mı
     skip: ileri giderken iş zaten yapılmışsa atla · manual: yazma adımı (kendiliğinden ilerlemez)
     pill: işi denetlenmese de hap olarak başlasın
     --------------------------------------------------------------- */
  const GUIDES = {
    1: { name: 'Gözlem', lead: 'Bir tepkimeyi <b>yap</b>, gördüğünü <b>kendi cümlenle</b> yaz.', steps: [
      { short: 'Tepkime seç', skip: true,
        key: 'Karttan <b>bir tepkime seç</b>.',
        text: 'Önce yalnızca maddelerin <b>adları</b> görünür; formüller 5. aşamada açılır. Başka tepkime için karttaki <b>aşağı oka</b> basarsın.' + (T.Iki.on ? '' : '<br><span class="muted">Sürükle: kamerayı döndür · tekerlek ya da iki parmak: yakınlaştır</span>'),
        target: first(() => $('#reaction-panel'), () => $('#m-rail [data-p=mat]')),
        check: () => !!d().reaction },
      { short: 'Gözlük ve eldiveni tak', skip: true,
        key: 'Önce <b>gözlük ve eldiveni tak</b>.',
        text: 'Koruyucu gözlük ve maddelere uygun eldiven kullanılır. Gerçek laboratuvarda öğretmen gözetiminde çalışılır.',
        target: first(() => $('#safety-card'), () => $('#btn-wear-dock')),
        check: () => T.Lab.safetyWorn() || ['pouring', 'reacting', 'done'].includes(T.Lab.state) || !!d().done[1] },
      { short: 'İlk sıcaklığı kaydet', skip: true,
        key: '<b>İlk sıcaklığı</b> termometreden oku, kaydet.',
        text: 'Ekrandaki sayıyı virgülden sonrasıyla birlikte deftere yaz. Sayı küçük görünüyorsa <b>' + (T.Iki.on ? 'termometreye dokun' : '+</b> ile yaklaş<b>') + '</b>.',
        target: first(() => $('#nt-card'), () => $('#m-rail [data-p=nb]')),
        check: () => !!d().tFirst || ['pouring', 'reacting', 'done'].includes(T.Lab.state) || !!d().done[1] },
      { short: 'Aktar ve karıştır', skip: true,
        key: '<b>Aktar ve karıştır</b>’a bas.',
        text: 'Küçük beherdeki çözelti büyük behere aktarılır. İstersen küçük ' + (T.Iki.on ? 'behere <b>dokunabilirsin</b>.' : 'beheri tutup büyük beherin üzerine <b>sürükleyebilirsin</b>.'),
        target: first(() => $('#btn-pour')),
        check: () => ['pouring', 'reacting', 'done'].includes(T.Lab.state) || !!d().done[1] },
      { short: 'Dikkatle izle', skip: true, at: 'left',
        key: '<b>Karışımı ve termometreyi</b> gözlemle 👀',
        text: 'Sıvının görünüşü değişiyor mu, dipte bir şey birikiyor mu, sıcaklık değişiyor mu?<br><span class="muted">Üstteki ince bar gözlem süresini gösterir.</span>',
        target: () => null,
        check: () => T.Lab.state === 'done' || !!d().done[1] },
      { short: 'Gözlemini yaz ve kontrol ettir',
        key: 'Gördüğünü <b>deftere yaz</b>, sonra <b>Kontrol et</b>.',
        text: 'Önce <b>son sıcaklığı</b> termometreden oku ve kaydet. Sonra <b>kapta gördüğünü</b> ve <b>sıcaklığın yönünü</b> kendi cümlelerinle yaz. Formül ya da tanecik adı gerekmez. Yazdıkça anlaşılan ölçüt maviye döner; doğru olup olmadığını <b>Kontrol et</b> söyler. Eksikse cevap söylenmez, ipucu verilir.',
        target: first(() => (T.Stage1.needTemp() ? $('#nt-card') : null), () => $('#obs-text'), () => $('#m-rail [data-p=nb]')),
        check: () => !!d().done[1] }
    ] },
    2: { name: NAME(2), lead: 'Tepkimenin <b>öncesini ve sonrasını</b> taneciklerle oluşturacaksın.', steps: [
      { short: 'Havuzdan tanecik ekle', skip: true,
        key: 'Havuzdan <b>öncesindeki taneciklere</b> dokun.',
        get text() { return 'Kaplarda hangi maddeler vardı? ' + (d().reaction === 'nh3_hcl' ? 'Bu deneyde maddeler gaz hâlinde karşılaşır; gazlar <b>molekülleriyle</b> gösterilir.'
          : 'Çözünen tuzlar, kuvvetli asitler ve kuvvetli bazlar suda <b>iyonlarına ayrılır</b> (kuvvetli elektrolit). Şeker gibi moleküler çözünenler ayrılmaz.') + ' Yanlış eklediğin taneciğe modelde dokunarak geri al. Takılırsan <b>💡 İpucu al</b>.'; },
        target: first(() => S2().builder.gridEl),
        check: () => hasAny(d().model && d().model.before) },
      { short: 'Sonrasını oluştur', skip: true,
        key: '<b>Sonrası</b> seçeneğine geç ve sonrasını oluştur.',
        text: 'Deneyde ne gözlemlemiştin? Oluşan yeni maddeleri ve <b>değişmeden kalan</b> tanecikleri ekle.',
        target: first(() => (S2().builder.target === 'after' ? S2().builder.gridEl : S2().builder.switchEl),
          () => (S2().builder.target === 'after' ? S2().builder.gridEl : byText('.m-tabs button', /Sonra/))),
        check: () => hasAny(d().model && d().model.after) },
      { short: 'Atom sayacını oku',
        key: 'Her atom için <b>önce = sonra</b> olmalı.',
        text: 'Eşitse satırda ✓. En alttaki <b>Toplam yük</b> de önce ve sonra eşit olmalı; hepsi eşitse “⚖️ Atomlar ve yük korunuyor”. <b>▶ Canlandır</b> ile atomların yeniden düzenlenmesini izleyebilirsin.',
        target: first(() => S2().builder.counterEl) },
      { short: 'Modeli kaydet', pill: true,
        key: '<b>Modeli kaydet</b>, takibe geç.',
        text: 'Model yanlışsa sonraki aşamalarda düzeltme fırsatın olacak.',
        target: first(() => S2().nextBtn, () => byText('.m-tabs button', /Kontrol/)) }
    ] },
    3: { name: NAME(3), lead: 'Seçtiğin <b>atomun veya iyonun</b> tepkime sonrasındaki yerini bul.', steps: [
      { short: 'Görev kartını oku',
        key: 'Görev kartı <b>hangi atomu veya iyonu</b> izleyeceğini söyler.',
        text: 'Çalışacağın kart vurgulanır. Telefonda görev alttaki şeritte.',
        target: first(() => S3().side) },
      { short: 'Tepkime öncesinde seçim yap', skip: true,
        key: '<b>Tepkime öncesi</b> kartında o atoma veya iyona dokun.',
        text: 'Seçtiğin, sarı halkayla işaretlenir. Renk anahtarı görev kartının altında.',
        target: first(() => S3().pBefore),
        check: () => S3().ti > 0 || S3().step >= 2 || !!d().done[3] },
      { short: 'Oynat ve izle', skip: true,
        key: '<b>▶ Oynat</b> ve sarı halkayı izle.',
        text: 'Kaydırıcıyla ileri geri sarabilirsin.',
        target: first(() => S3().playBtn, () => S3().pBefore),
        check: () => S3().ti > 0 || S3().step >= 3 || !!d().done[3] },
      { short: 'Tepkime sonrasında yerini bul', skip: true,
        key: '<b>Tepkime sonrası</b> kartında atomun veya iyonun yerini bul.',
        text: 'Her görevde aynı üç adım: seç → oynat → bul. Görevler bitince <b>Modeli sına</b>.',
        target: first(() => S3().pAfter),
        check: () => S3().ti > 0 || S3().step >= 4 || !!d().done[3] }
    ] },
    4: { name: NAME(4), lead: 'Modelini <b>çalıştırıp</b> beş ölçütle sınayacaksın.', steps: [
      { short: 'Beş ölçüt',
        key: 'Modelin <b>beş ölçütle</b> sınanır.',
        text: 'Sistem doğru cevabı söylemez; hatanın hangi atomda ya da tanecikte olduğunu görünür kılar.',
        target: first(() => S4().critEl) },
      { short: 'Modeli çalıştır', skip: true,
        key: '<b>▶ Modeli çalıştır</b>’a bas ve izle.',
        text: 'Modelde eksik ya da fazla gösterilen atom <b>kırmızı halkayla</b> işaretlenir.',
        target: first(() => S4().runBtn),
        check: () => !!d().done[4] || /\b(ok|bad|warn|fail|err)\b/.test(S4().statEl.className) },
      { short: 'Sonucu oku',
        key: '<b>✗ olan ölçüt</b> hatanın yerini gösterir.',
        text: 'Hepsi ✓ ise modelin doğru: üç gösterime geç. ✗ varsa altındaki kısa nedeni oku, <b>✎ Modeli düzenle</b> ile düzeltip yeniden sına.',
        target: first(() => S4().critEl) }
    ] },
    5: { name: NAME(5), lead: 'Aynı tepkimenin <b>üç gösterimini</b> birbirine bağlayacaksın.', steps: [
      { short: 'Üç gösterim',
        key: 'Aynı tepkime <b>üç şekilde</b> gösterilir.',
        text: '👁 <b>Makroskobik</b>: kapta gözle görülen · ⚛ <b>Tanecik</b>: atomlar, iyonlar · ✎ <b>Sembolik</b>: denklem. Formüller ilk kez burada açılır.',
        target: first(() => $('.grid-three')) },
      { short: 'Öncesi / sonrası', pill: true,
        key: '<b>Tepkime öncesi / sonrası</b> ile kabı karşılaştır.',
        text: 'Kabın karıştırmadan önceki ve sonraki hâli arasında geçiş yapar.',
        target: first(() => S5().macroBtns) },
      { short: 'Terimlere dokun', skip: true,
        key: 'Denklemdeki <b>her terime</b> dokun.',
        text: 'Dokunduğun terimin karşılığı kapta ve tanecik modelinde aynı anda halkayla işaretlenir.',
        target: first(() => S5().eqEl),
        check: () => !!d().done[5] || (S5().termEls && Object.keys(S5().termEls).every((k) => S5().seen.has(k))) },
      { short: 'Soruyu cevapla', skip: true,
        key: 'Sembolik kartın altındaki <b>soruyu cevapla</b>.',
        text: 'Vurgular ilk yanıtından sonra açılır. Yanılırsan ipucu kapta nereye bakacağını söyler; doğru yanıtın nedenini de seçersin.',
        target: first(() => S5().quizEl, () => S5().eqEl),
        check: () => !!d().done[5] }
    ] },
    6: { name: NAME(6), lead: 'İki gösterim verilir, <b>eksik olan üçüncüsünü</b> sen üretirsin.', steps: [
      { short: 'Üç görev',
        key: '<b>Üç görev</b> var; her biri farklı bir tepkimeyle.',
        text: 'Soldaki kutular sırayı gösterir: verilen iki gösterim üstte, üreteceğin <b>?</b> en altta.',
        target: first(() => S6().tabsEl, () => S6().area) },
      { short: 'Verilenleri incele', skip: true,
        key: 'Verilen <b>iki gösterimi incele</b>.',
        text: '<b>Göreve başla</b>, kutuları sırayla aç; <b>İnceledim</b> deyince <b>?</b> kutusu açılır.',
        target: first(() => S6().area),
        check: () => S6().step >= 2 || !!d().done[6] },
      { short: 'Eksik gösterimi üret', skip: true,
        key: '<b>?</b> kutusunda eksik gösterimi üret ve <b>kontrol et</b>.',
        text: 'Model, gözlem cümlesi ya da denklem: verilen iki gösterimle tutarlı olmalı.',
        target: first(() => S6().area),
        check: () => { const k = ['micro', 'macro', 'sym'][S6().idx]; return !!d().done[6] || !!(d().tasks6 && d().tasks6[k] && d().tasks6[k].ok); } },
      { short: 'Sıradaki görev', pill: true,
        key: '<b>Sıradaki göreve geç</b>; aynı düzen.',
        text: 'Üç görev bitince son aşamaya geçersin.',
        target: first(() => byText('#ws-body button', /Sıradaki göreve geç|Son aşama/), () => S6().tabsEl) }
    ] },
    7: { name: NAME(7), lead: 'Arkadaşının <b>hatalı modelini</b> bulup geliştirecek ve açıklayacaksın.', steps: [
      { short: 'Hatalı model',
        key: 'Arkadaşının modeli <b>hatalı</b>; hatayı sen bulacaksın.',
        text: 'Hataların ne olduğu söylenmez: önce şüphelen, sonra çalıştırıp beş ölçütle sına, geliştir ve açıkla.',
        target: first(() => S7().trioEl, () => $('#ws-task')) },
      { short: 'Şüphelen', skip: true,
        key: 'Yanlış sandığın <b>taneciğe dokun</b>.',
        text: 'Sarı <b>?</b> ile işaretlenir. Emin değilsen boş bırakabilirsin.',
        target: first(() => S7().trioEl),
        check: () => { const s = d().s7 || {}; return (s.sus && s.sus.length > 0) || !!s.checked || !!s.fixed; } },
      { short: 'Çalıştır', skip: true,
        key: '<b>▶ Çalıştır ve kontrol et</b>.',
        text: 'Hangi ölçütler ✕ oldu, şüphelerin doğru çıktı mı?',
        target: first(() => S7().runBtn),
        check: () => { const s = d().s7 || {}; return !!s.checked || !!s.fixed; } },
      { short: 'Geliştir', skip: true,
        key: '<b>Geliştir</b>, sonra <b>▶ Yeniden çalıştır</b>.',
        text: '<b>Modeli geliştirmeye geç</b>; yanlış taneciğe dokunup çıkar, alttaki şeritten doğrusunu ekle.',
        target: first(() => byText('#ws-body button', /Modeli geliştirmeye geç/), () => S7().leftEl),
        check: () => !!(d().s7 && d().s7.fixed) },
      { short: 'Açıkla ve gönder', skip: true,
        key: 'Düzeltmeni <b>açıkla ve gönder</b>.',
        text: 'Atom türü ve sayısı, <b>toplam yük</b>, tanecikler ve <b>gözlemle</b> ilişkilendir.',
        target: first(() => $('.justify-box'), () => byText('#ws-body button', /Açıklamaya geç/), () => $('.s7-panel')),
        check: () => !!(d().s7 && d().s7.justified) }
    ] }
  };

  /* ---------- tercih: hangi aşamaların rehberi görüldü, kendiliğinden açılsın mı ---------- */
  const KEY = 'tuy-rehber-v1';
  // Rehber artık kendiliğinden açılmaz; öğrenci ? ile açar ya da ? menüsünden "kendiliğinden aç"ı seçer.
  // autoV 2: eski kayıtlarda "auto: true" varsayılan olarak yazıldığından bir kez kapatılır; sonraki seçim korunur.
  const pref = (() => { try { return Object.assign({ seen: {}, auto: false }, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { return { seen: {}, auto: false }; } })();
  if (pref.autoV !== 2) { pref.auto = false; pref.autoV = 2; }
  const savePref = () => { try { localStorage.setItem(KEY, JSON.stringify(pref)); } catch (e) { /* yok */ } };
  const modalOpen = () => { const m = $('#modal'); return document.documentElement.classList.contains('intro-on') || (!!m && !m.classList.contains('hidden')); };

  const Guide = {
    active: false,
    stage: 0,
    i: -1,
    mini: false,

    /** App.go her aşama değişiminde çağırır */
    onStage(n) {
      if (this.active && this.stage !== n) this.end(false);
      clearTimeout(this.waitT);
      if (!pref.auto || pref.seen[n] || !GUIDES[n]) return;
      const t0 = performance.now();
      const tryOpen = () => {
        if (cur() !== n || this.active) return;
        if (modalOpen() || performance.now() - t0 < 700) { this.waitT = setTimeout(tryOpen, 400); return; }
        this.intro(n);
      };
      this.waitT = setTimeout(tryOpen, 400);
    },

    /** ? menüsünden: bulunulan aşamanın rehberini baştan aç */
    open(n) {
      n = n || cur();
      if (this.active) this.end(false);
      this.intro(n);
    },

    intro(n) {
      pref.seen[n] = true; savePref();
      this.stage = n; this.i = -1;
      this.build();
      this.paintBtn();
      this.render();
    },

    begin() {
      this.i = -1;
      this.next();
    },

    /** sıradaki adım; ileri giderken zaten yapılmış “skip” adımlarını atla */
    next() {
      const g = GUIDES[this.stage];
      let j = this.i + 1;
      while (j < g.steps.length && g.steps[j].skip && g.steps[j].check && safe(g.steps[j].check)) j++;
      if (j >= g.steps.length) { this.end(true); return; }
      this.show(j);
    },

    show(i) {
      this.i = i;
      this.passedShown = null;
      this.render();
    },

    build() {
      if (this.card) return;
      this.active = true;
      document.body.classList.add('tut-on');
      this.ring = h('div#tut-ring');
      this.card = h('div#tut-card', { role: 'dialog', 'aria-live': 'polite', 'aria-label': 'Aşama rehberi' });
      this.pill = h('div#tut-pill', { role: 'button', tabindex: '0', 'aria-label': 'Rehber adımı: ayrıntıyı aç' });
      this.pill.addEventListener('click', (e) => {
        if (e.target.closest('.tp-nx')) { e.stopPropagation(); this.next(); return; }
        this.setMini(false);
      });
      this.pill.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); this.setMini(false); } });
      document.body.appendChild(this.ring);
      document.body.appendChild(this.card);
      document.body.appendChild(this.pill);
      clearInterval(this.tickTimer);
      this.tickTimer = setInterval(() => this.tick(), 250);
      const f = () => { if (!this.active) return; this.place(false); this.raf = requestAnimationFrame(f); };
      this.raf = requestAnimationFrame(f);
    },

    end(done) {
      if (!this.active) return;
      this.active = false;
      clearInterval(this.tickTimer);
      cancelAnimationFrame(this.raf);
      [this.card, this.pill, this.ring].forEach((e) => e && e.remove());
      this.card = this.pill = this.ring = null;
      this.mini = false;
      document.body.classList.remove('tut-on');
      this.paintBtn();
      if (done) U.toast(`✓ Aşama ${this.stage} rehberi bitti · ? ile yeniden açabilirsin`);
    },

    /** kartı (ya da tanıtımı) yeniden çiz; iş adımları hap olarak başlar */
    render() {
      const g = GUIDES[this.stage], c = this.card, n = this.stage;
      c.innerHTML = '';
      c.appendChild(h('div.tut-arrow'));
      const intro = this.i < 0, st = intro ? null : g.steps[this.i];
      c.appendChild(h('div.tut-top', null,
        h('span.tut-badge', { text: '🎓 Rehber' }),
        h('span.tut-kicker', { text: `Aşama ${n}/7 · ${g.name}` }),
        intro ? null : h('span.tut-count', { text: `${this.i + 1}/${g.steps.length}` }),
        intro ? null : h('button.tut-x.tut-min', { title: 'Küçült', 'aria-label': 'Rehberi küçült', text: 'Küçült', onclick: () => this.setMini(true) }),
        h('button.tut-x', { title: 'Rehberi kapat', 'aria-label': 'Rehberi kapat', text: 'Kapat', onclick: () => { this.end(false); U.toast('Rehberi istediğin zaman aşama adının yanındaki ? ile yeniden açabilirsin.'); } })));
      c.appendChild(h('div.tut-prog', null, h('i', { style: { width: (intro ? 0 : Math.round(((this.i + 1) / g.steps.length) * 100)) + '%' } })));
      if (intro) {
        c.appendChild(h('h3', { text: 'Bu aşamada ne yapacaksın?' }));
        c.appendChild(h('div.tut-lead', { html: g.lead }));
        c.appendChild(h('ol.tut-steps', null, g.steps.map((s) => h('li', { text: s.short }))));
        c.appendChild(h('div.tut-actions', null,
          h('button.btn.ghost.sm.tut-self', { text: 'Kendim keşfederim', onclick: () => { this.end(false); U.toast('Rehberi istediğin zaman aşama adının yanındaki ? ile açabilirsin.'); } }),
          h('span.grow'),
          h('button.btn.primary.sm', { text: `Başla · ${g.steps.length} adım →`, onclick: () => this.begin() })));
        c.classList.add('center');
        this.statusEl = null;
        this.paintPill();
        this.setMini(false);
        return;
      }
      c.classList.remove('center');
      c.appendChild(h('div.tut-lead', { html: st.key }));
      c.appendChild(h('div.tut-text', { html: st.text }));
      this.statusEl = h('div.tut-status');
      c.appendChild(this.statusEl);
      const last = this.i === g.steps.length - 1;
      this.backBtn = h('button.btn.ghost.sm', { text: '← Geri', onclick: () => this.show(this.i - 1) });
      this.backBtn.disabled = this.i === 0;
      this.nextBtn = h('button.btn.primary.sm', { text: last ? 'Bitir ✓' : 'İleri\u00a0→', onclick: () => this.next() });
      c.appendChild(h('div.tut-actions', null, this.backBtn, h('span.grow'), this.nextBtn));
      this.tick();
      this.paintPill();
      this.setMini(!!(st.check || st.pill));
    },

    /** hap (küçük) ile kart (ayrıntı) arasında geç */
    setMini(v) {
      if (!this.card) return;
      this.mini = !!v && this.i >= 0;
      this.card.style.display = this.mini ? 'none' : '';
      this.pill.style.display = this.mini ? '' : 'none';
      this.place(true);
    },

    paintPill() {
      const p = this.pill;
      if (!p) return;
      p.innerHTML = '';
      if (this.i < 0) return;
      const g = GUIDES[this.stage], st = g.steps[this.i];
      const ok = !st.check || this.passedShown === true;
      const last = this.i === g.steps.length - 1;
      p.classList.toggle('ok', !!st.check && ok);
      p.appendChild(h('span.tp-n', { text: st.check && ok ? '✓' : `${this.i + 1}/${g.steps.length}` }));
      p.appendChild(h('span.tp-t', { html: st.key }));
      p.appendChild(h('span.tp-i', { text: 'i', title: 'Ayrıntı', 'aria-hidden': 'true' }));
      if (ok) p.appendChild(h('button.tp-nx', { text: last ? 'Bitir' : 'İleri', title: last ? 'Rehberi bitir' : 'Sonraki adım', 'aria-label': last ? 'Rehberi bitir' : 'Sonraki adım' }));
    },

    /** adım tamamlandı mı? (iş yapılınca kısa bir ✓, sonra kendiliğinden ilerle) */
    tick() {
      if (!this.active || !this.card) return;
      if (cur() !== this.stage) { this.end(false); return; }
      if (this.i < 0) return;
      const st = GUIDES[this.stage].steps[this.i], s = this.statusEl;
      if (!st.check) { s.className = 'tut-status'; s.innerHTML = ''; this.nextBtn.disabled = false; return; }
      const ok = !!safe(st.check);
      if (ok === this.passedShown) return;
      if (ok && this.passedShown === false && !st.manual && !this.advancing) {
        this.advancing = true;
        const at = this.i;
        setTimeout(() => { this.advancing = false; if (this.active && this.i === at) this.next(); }, 900);
      }
      this.passedShown = ok;
      this.nextBtn.classList.toggle('pulse', ok);
      s.className = 'tut-status ' + (ok ? 'ok' : 'todo');
      s.innerHTML = ok ? '✓ Bu adım tamam.' : '👉 Sıra sende.';
      this.paintPill();
      if (ok) T.Audio.click();
    },

    /** vurgu halkasını hedefe oturt; kartı / hapı hedefi kapatmayacak bir yere yerleştir */
    place(instant) {
      if (!this.card) return;
      const ring = this.ring, mini = this.mini;
      const st = this.i >= 0 ? GUIDES[this.stage].steps[this.i] : null;
      const box = mini ? this.pill : this.card;
      const el = st && st.target ? safe(st.target) : null;
      let r = vis(el) ? el.getBoundingClientRect() : null;
      const sa = window.TUY_SA || { l: 0, r: 0, t: 0, b: 0 };
      const m = 12, mL = m + sa.l, mR = m + sa.r, mB = m + sa.b, top0 = 80 + sa.t;
      const W = innerWidth, H = innerHeight;
      const cw = box.offsetWidth, ch = box.offsetHeight;
      if (r) {
        const p = 6;
        ring.style.display = 'block';
        ring.style.left = (r.left - p) + 'px'; ring.style.top = (r.top - p) + 'px';
        ring.style.width = (r.width + 2 * p) + 'px'; ring.style.height = (r.height + 2 * p) + 'px';
      } else ring.style.display = 'none';
      let x, y, side = '';
      const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
      if (!r) {
        x = (W - cw) / 2;
        // 'left': kabı kapatmamak için sol üste yerleş
        if (st && st.at === 'left') { x = mL + 8; y = top0 + 8; } else y = mini ? top0 + 8 : clamp((H - ch) / 2, top0, H - ch - mB);
      } else {
        const g = mini ? 10 : 18;
        const cands = [
          [r.right + g, clamp(r.top, top0, H - ch - mB)],
          [r.left - g - cw, clamp(r.top, top0, H - ch - mB)],
          [clamp(r.left + r.width / 2 - cw / 2, mL, W - cw - mR), r.bottom + g],
          [clamp(r.left + r.width / 2 - cw / 2, mL, W - cw - mR), r.top - g - ch]
        ];
        const fits = ([cx, cy]) => cx >= mL && cx + cw <= W - mR && cy >= m + sa.t && cy + ch <= H - mB;
        const sides = ['left', 'right', 'top', 'bottom']; // okun kartın hangi kenarında olacağı
        // dikey telefonda hap hedefin üstüne/altına gelsin: hedef alt yarıdaysa önce üstü (alt menüleri kapatmasın)
        if (mini && document.documentElement.classList.contains('phone-p')) {
          const ord = r.top + r.height / 2 > H / 2 ? [3, 2, 0, 1] : [2, 3, 0, 1];
          const c2 = ord.map((k) => cands[k]), s2 = ord.map((k) => sides[k]);
          cands.splice(0, 4, ...c2); sides.splice(0, 4, ...s2);
        }
        const bi = cands.findIndex(fits);
        let best = bi >= 0 ? cands[bi] : null;
        if (best) side = sides[bi];
        if (!best) {
          // hedef çok büyük: hap hedefin alt/üst kenarına, kart hedefle en az örtüşen köşeye
          const cx0 = clamp(r.left + r.width / 2 - cw / 2, mL, W - cw - mR);
          const corners = mini
            ? [[cx0, clamp(r.bottom - ch - 10, top0, H - ch - mB)], [cx0, clamp(r.top + 10, top0, H - ch - mB)]]
            : [[W - cw - mR, H - ch - mB], [mL, H - ch - mB], [W - cw - mR, top0], [mL, top0]];
          const ov = ([cx, cy]) => Math.max(0, Math.min(cx + cw, r.right) - Math.max(cx, r.left)) * Math.max(0, Math.min(cy + ch, r.bottom) - Math.max(cy, r.top));
          best = mini ? corners[0] : corners.reduce((a, b) => (ov(b) < ov(a) ? b : a));
        }
        [x, y] = best;
      }
      box.style.transition = instant ? 'none' : '';
      box.style.left = Math.round(x) + 'px';
      box.style.top = Math.round(y) + 'px';
      if (mini) return;
      if (box.dataset.side !== side) box.dataset.side = side;
      if (side === 'left' || side === 'right') box.style.setProperty('--arrow', clamp(r.top + r.height / 2 - y, 26, ch - 26) + 'px');
      else if (side) box.style.setProperty('--arrow', clamp(r.left + r.width / 2 - x, 26, cw - 26) + 'px');
    },

    /* ---------- ? düğmesi ve menüsü ---------- */
    paintBtn() {
      const b = $('#stepper .step-q');
      if (b) b.classList.toggle('on', this.active);
    },

    toggleMenu(force) {
      let mnu = $('#tut-menu');
      const open = force != null ? force : !mnu;
      if (mnu) mnu.remove();
      const q = $('#stepper .step-q');
      // aşama adının yanındaki “?” görünüyorsa onun altında, değilse ⚙ düğmesinin altında açılır
      const atQ = vis(q), btn = atQ ? q : $('#btn-settings');
      if (!open) return;
      const n = cur(), g = GUIDES[n];
      mnu = h('div#tut-menu', { role: 'menu' },
        h('button.tm-it.tm-main', { role: 'menuitem', onclick: () => { this.toggleMenu(false); if (this.active) this.end(false); else this.open(n); } },
          h('span', { text: this.active ? '✕' : '🎓' }), h('b', { text: this.active ? 'Rehberi kapat' : 'Bu aşamayı anlat' }), this.active ? null : h('small', { text: `${g.steps.length} adım` })),
        h('button.tm-it', { role: 'menuitem', onclick: () => { this.toggleMenu(false); this.overview(); } },
          h('span', { text: '🧭' }), h('b', { text: 'Tüm aşamaların özeti' })),
        T.notes ? h('button.tm-it', { role: 'menuitem', onclick: () => { this.toggleMenu(false); setTimeout(() => T.notes && T.notes.open(), 0); } },
          h('span', { text: 'ⓘ' }), h('b', { text: 'Model hakkında' })) : null,
        h('div.tm-sep'),
        h('button.tm-it.tm-tg' + (pref.auto ? '.on' : ''), { role: 'menuitemcheckbox', 'aria-checked': pref.auto ? 'true' : 'false', onclick: (e) => {
          pref.auto = !pref.auto; savePref();
          const it = e.currentTarget; it.classList.toggle('on', pref.auto); it.setAttribute('aria-checked', pref.auto ? 'true' : 'false');
        } }, h('span', { text: '⚙️' }), h('b', { text: 'Rehberi otomatik aç' }), h('i.tm-sw', { 'aria-hidden': 'true' })));
      document.body.appendChild(mnu);
      const r = btn.getBoundingClientRect();
      const w = mnu.offsetWidth;
      mnu.style.top = Math.round(r.bottom + 8) + 'px';
      mnu.style.left = Math.round(Math.max(8, Math.min(innerWidth - w - 8, atQ ? r.left - 16 : r.right - w))) + 'px';
      const off = (e) => {
        if (e.target.closest('#tut-menu, .step-q, #btn-guide-sm')) return;
        this.toggleMenu(false);
        document.removeEventListener('pointerdown', off, true);
      };
      document.addEventListener('pointerdown', off, true);
    },

    /* ---------- ana sayfa: “Nasıl çalışır?” turu (4 kart, giriş sayfasının kendi parçaları üzerinde) ---------- */
    homeTour() {
      const page = $('#intro');
      if (!page || $('#ht-card')) return;
      const STEPS = [
        { sel: '.wl-prog', t: 'Her tepkimede aynı 7 aşama', x: 'Önce <b>gözlem</b> yaparsın, sonra <b>taneciklerle modellersin</b>, en sonunda <b>sembollerle yazarsın</b>. Bir aşamayı bitirince sıradaki açılır.' },
        { sel: '.wl-pick', t: 'Bir madde çifti seç', x: 'Laboratuvarda deneyi <b>sen</b> yaparsın. Seçimini sonra laboratuvarda da değiştirebilirsin.' },
        { sel: null, t: 'Ekranda seni neler bekliyor?', x: 'Üstte 7 aşama sıralanır. Her aşamada şunlar elinin altında:',
          chips: ['⌂ Ana sayfa', '? Bu aşamayı anlat', '⚙ Ayarlar', '💡 İpucu'] },
        { sel: '#help-ok', t: 'Takılırsan yalnız değilsin', x: 'Aşama adının yanındaki <b>?</b> o aşamanın kısa rehberini açar. Cevabı söylemez, <b>yolu</b> gösterir.' }
      ];
      let i = 0;
      const dim = h('div#ht-dim'), hole = h('div#ht-hole'), card = h('div#ht-card', { role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Nasıl çalışır?' });
      document.body.append(dim, hole, card);
      const close = () => { dim.remove(); hole.remove(); card.remove(); removeEventListener('resize', place); document.removeEventListener('keydown', key, true); };
      const key = (e) => {
        if (e.key === 'Escape') { e.stopPropagation(); close(); }
        else if (e.key === 'ArrowRight') go(1); else if (e.key === 'ArrowLeft') go(-1);
      };
      // hedefi giriş sayfasının kendi kaydırmasıyla görünür yap (dış kapları kaydırmadan)
      const reveal = (el) => {
        let sc = el.parentElement;
        while (sc && sc !== document.body && !(/(auto|scroll)/.test(getComputedStyle(sc).overflowY) && sc.scrollHeight > sc.clientHeight + 1)) sc = sc.parentElement;
        if (!sc || sc === document.body) return;
        const r = el.getBoundingClientRect(), sr = sc.getBoundingClientRect();
        if (r.top < sr.top + 8 || r.bottom > sr.bottom - 8) sc.scrollTop += r.top - sr.top - Math.max(8, (sr.height - r.height) / 2);
      };
      const place = () => {
        const st = STEPS[i], el = st.sel ? $(st.sel, page) : null;
        const W = innerWidth, H = innerHeight, m = 10, cw = card.offsetWidth, ch = card.offsetHeight, g = 16;
        const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
        if (!vis(el)) {
          Object.assign(hole.style, { left: (W / 2) + 'px', top: (H / 2) + 'px', width: '0px', height: '0px', opacity: '0' });
          card.style.left = Math.round((W - cw) / 2) + 'px'; card.style.top = Math.round((H - ch) / 2) + 'px';
          return;
        }
        const r = el.getBoundingClientRect(), p = 6;
        // hedef ekrandan taşıyorsa vurgu görünen kısımla sınırlı kalsın
        const top = clamp(r.top - p, 4, H - 8), bot = clamp(r.bottom + p, 8, H - 4);
        Object.assign(hole.style, { left: (r.left - p) + 'px', top: top + 'px', width: (r.width + 2 * p) + 'px', height: Math.max(0, bot - top) + 'px', opacity: '1' });
        const cy = clamp(top + (bot - top) / 2 - ch / 2, m, H - ch - m), cx = clamp(r.left + r.width / 2 - cw / 2, m, W - cw - m);
        const cands = [[r.right + g, cy], [r.left - g - cw, cy], [cx, bot + g], [cx, top - g - ch]];
        const fit = ([x, y]) => x >= m && x + cw <= W - m && y >= m && y + ch <= H - m;
        let best = cands.find(fit);
        if (!best) {
          // sığmıyorsa hedefle en az örtüşen köşe
          const ov = ([x, y]) => Math.max(0, Math.min(x + cw, r.right) - Math.max(x, r.left)) * Math.max(0, Math.min(y + ch, bot) - Math.max(y, top));
          best = [[W - cw - m, H - ch - m], [m, H - ch - m], [W - cw - m, m], [m, m]].reduce((a, b) => (ov(b) < ov(a) ? b : a));
        }
        card.style.left = Math.round(best[0]) + 'px'; card.style.top = Math.round(best[1]) + 'px';
      };
      const render = () => {
        const st = STEPS[i], last = i === STEPS.length - 1;
        card.innerHTML = '';
        card.appendChild(h('div.ht-k', { text: `Nasıl çalışır? · ${i + 1}/${STEPS.length}` }));
        card.appendChild(h('b.ht-t', { text: st.t }));
        card.appendChild(h('div.ht-x', { html: st.x }));
        if (st.chips) card.appendChild(h('div.ht-chips', null, st.chips.map((c) => h('span', { text: c }))));
        card.appendChild(h('div.ht-row', null,
          h('div.ht-dots', { 'aria-hidden': 'true' }, STEPS.map((s, j) => h('i' + (j === i ? '.on' : '')))),
          h('span.grow'),
          i > 0 ? h('button.btn.ghost.sm', { type: 'button', text: 'Geri', onclick: () => go(-1) }) : h('button.btn.ghost.sm', { type: 'button', text: 'Geç', onclick: close }),
          h('button.btn.primary.sm', { type: 'button', text: last ? 'Başla 🧪' : 'İleri\u00a0→', onclick: () => { if (last) { close(); const ok = $('#help-ok', page); if (ok) ok.click(); } else go(1); } })));
        const el = st.sel ? $(st.sel, page) : null;
        if (vis(el)) reveal(el);
        place();
        const nb = card.querySelector('.btn.primary'); if (nb) nb.focus({ preventScroll: true });
      };
      const go = (d) => { const j = i + d; if (j < 0 || j >= STEPS.length) return; i = j; render(); };
      addEventListener('resize', place);
      document.addEventListener('keydown', key, true);
      render();
      try { T.Audio.click(); } catch (e) { /* ses yok */ }
    },

    /** tüm aşamalar: açılır liste. Aynı anda tek aşama açık; ilk açılışta bulunulan aşama. */
    overview() {
      const list = h('div.tut-ov-list');
      let open = cur();
      const rows = Object.keys(GUIDES).map(Number).map((k) => {
        const g = GUIDES[k], locked = k > (d().maxStage || 1), done = !!(d().done && d().done[k]);
        const btn = h('button.tut-ov-row', { type: 'button', 'aria-controls': 'tut-ov-' + k },
          h('span.tut-ov-n', { text: done && k !== cur() ? '✓' : String(k), 'aria-hidden': 'true' }),
          h('b', null, h('span.sr-only', { text: k + '. aşama: ' }), g.name),
          locked ? h('span.tut-ov-lk', { text: '🔒', 'aria-hidden': 'true' }) : null,
          h('i.tut-ov-ch', { 'aria-hidden': 'true' }));
        const body = h('div.tut-ov-b', { id: 'tut-ov-' + k },
          h('p', { html: g.lead }),
          h('ol', null, g.steps.map((s) => h('li', { text: s.short }))),
          locked ? h('small', { text: 'Sırası gelince açılır' })
            : h('button.btn.sm', { type: 'button', text: '🎓 Bu aşamayı anlat', onclick: () => {
              U.closeModal();
              if (k === cur()) { this.open(k); return; }
              T.App.go(k);
              setTimeout(() => { if (cur() === k) this.open(k); }, 500);
            } }));
        btn.addEventListener('click', () => { open = open === k ? 0 : k; paint(); btn.scrollIntoView({ block: 'nearest' }); if (open) body.scrollIntoView({ block: 'nearest' }); });
        const el = h('div.tut-ov-st' + (k === cur() ? '.on' : '') + (locked ? '.lock' : done ? '.ok' : ''), null, btn, body);
        list.appendChild(el);
        return { k, btn, body, el };
      });
      const paint = () => rows.forEach((r) => { const o = r.k === open; r.el.classList.toggle('open', o); r.btn.setAttribute('aria-expanded', o ? 'true' : 'false'); r.body.hidden = !o; });
      paint();
      U.modal(h('div.tut-ov', null, h('h2', { text: '🧭 Aşamalar ve rehber adımları' }), list), { cls: 'tut-ov-card' });
    }
  };

  // Esc: menüyü kapat
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && $('#tut-menu')) Guide.toggleMenu(false); });

  T.Guide = Guide;
  T.GUIDES = GUIDES;
})(window.TUY);
