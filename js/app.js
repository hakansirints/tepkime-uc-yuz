/* Uygulama akışı: yükleme, 7 aşamalı ilerleme çubuğu, aşamalar arası geçiş. */
(function (T) {
  'use strict';
  const U = T.U, S = T.State;

  const META = {
    2: { sub: 'Ürünleri hazır vermek yerine sen oluşturuyorsun: tepkime öncesindeki ve sonrasındaki tanecikleri havuzdan seçip yerleştir.' },
    3: { sub: 'Seçtiğin atomun veya iyonun tepkime sonrasındaki yerini bul.' },
    4: { sub: 'Modelin çalıştırılır. Sistem doğru cevabı söylemez; hatanın hangi atom ya da tanecikte olduğunu görünür kılar.' },
    5: { sub: 'Bir öğeye dokun: aynı öğe diğer iki gösterimde de aynı anda vurgulanır.' },
    6: { sub: 'Her görevde bir gösterim eksik. Eksik olanı sen üreteceksin.' },
    7: { sub: 'Hata türleri verilmez. Modeli bilimsel açıdan incele, düzelt, yeniden çalıştır ve gerekçelendir.' }
  };

  const App = {
    current: 0,
    stages: {},
    async start() {
      const fill = U.$('#loader-fill');
      // Çubuk transform ile ilerler (tarayıcının ayrı katmanında, JS meşgulken de akar).
      // Her adımda bildirilen yüzdeye hızla gelir, sonra bir sonraki adıma doğru yavaşça sürünür;
      // hedefler hep artar, böylece çubuk geri gitmez.
      const progress = (p) => {
        const end = p >= 100;
        const target = end ? 100 : Math.min(96, p + (100 - p) * 0.35);
        fill.style.transition = end ? 'transform .35s ease-out' : 'transform 6s cubic-bezier(.15,.75,.25,1)';
        fill.style.transform = `scaleX(${target / 100})`;
      };
      progress(4);
      if (typeof THREE === 'undefined') {
        U.$('#loader .loader-card p').innerHTML = '3B kütüphane yüklenemedi. İnternet bağlantını kontrol edip sayfayı yenile.';
        return;
      }
      S.load();
      if (T.Iki.on) T.Iki.kur();
      try {
        await T.Lab.init(U.$('#lab-canvas'), progress);
      } catch (err) {
        console.error(err);
        if (!T.Iki.on) { T.Iki.oto(); return; } // 3B açılamadı: 2B görünümle yeniden dene
        U.$('#loader .loader-card p').innerHTML = 'Laboratuvar başlatılamadı. Sayfayı yenile ya da başka bir tarayıcı dene.';
        return;
      }
      this.stages = { 1: T.Stage1, 2: T.Stage2, 3: T.Stage3, 4: T.Stage4, 5: T.Stage5, 6: T.Stage6, 7: T.Stage7 };
      this.bindTop();
      this.renderStepper();
      const d = S.data;
      if (d.reaction) T.Lab.setReaction(T.REACTIONS[d.reaction]);
      U.$('#loader').classList.add('done');
      setTimeout(() => U.$('#loader').remove(), 800);
      this.go(Math.min(d.stage || 1, d.maxStage || 1), true);
      // Açılış doğrudan masa görünümünde (tepkime seçiliyse yakın görünümde)
      if (this.current === 1 && S.data.reaction && T.Lab.viewName === 'bench') T.Lab.setView('close');
      T.Iki.izle();
      if (T.Iki.donus()) this._welcomed = true; // görünüm değişti: kaldığı yerden devam
      // giriş sayfası: karşılama kartı her açılışta (ilerleme varsa "Devam et" düğmesiyle)
      if (!this._welcomed) { this._welcomed = true; setTimeout(() => this.help(true), 350); }
    },
    bindTop() {
      // açık / koyu tema
      const root = document.documentElement;
      const themeBtn = U.$('#btn-theme');
      const paintTheme = () => {
        const dark = root.getAttribute('data-theme') !== 'light';
        themeBtn.querySelector('.sm-ic').textContent = dark ? '🌙' : '☀️';
        themeBtn.querySelector('.sm-val').textContent = dark ? 'Koyu' : 'Aydınlık';
        themeBtn.querySelector('.sm-lbl').textContent = dark ? 'Koyu' : 'Aydınlık'; // yuvarlak düğmenin altında tema adı yazar
        themeBtn.setAttribute('aria-label', 'Tema: ' + (dark ? 'Koyu' : 'Aydınlık'));
        themeBtn.title = dark ? 'Açık temaya geç' : 'Koyu temaya geç';
        const mc = document.querySelector('meta[name="theme-color"]');
        if (mc) mc.setAttribute('content', dark ? '#05070c' : '#eef1f6');
      };
      themeBtn.addEventListener('click', () => {
        const next = root.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
        root.setAttribute('data-theme', next);
        try { localStorage.setItem('tuy-tema', next); } catch (e) { /* yok */ }
        paintTheme();
      });
      // kullanıcı seçim yapmadıysa sistem değişimini izle
      if (window.matchMedia) {
        matchMedia('(prefers-color-scheme: light)').addEventListener('change', (e) => {
          let saved = null;
          try { saved = localStorage.getItem('tuy-tema'); } catch (er) { /* yok */ }
          if (!saved) { root.setAttribute('data-theme', e.matches ? 'light' : 'dark'); paintTheme(); }
        });
      }
      paintTheme();
      // 3B atomların üstündeki element harfleri (C, O, Na…): renk tek başına yetmesin
      const letBtn = U.$('#btn-letters');
      const paintLetters = () => { const on = T.Viewer.letters; letBtn.setAttribute('aria-checked', String(on)); letBtn.classList.toggle('on', on); letBtn.querySelector('.sm-val').textContent = on ? 'Açık' : 'Kapalı'; };
      paintLetters();
      letBtn.addEventListener('click', () => { T.Viewer.setLetters(!T.Viewer.letters); paintLetters(); });
      U.$('#btn-sound').addEventListener('click', () => {
        const on = T.Audio.toggle(), sb = U.$('#btn-sound');
        U.$('#btn-sound .sm-ic').textContent = on ? '🔊' : '🔇';
        U.$('#btn-sound .sm-val').textContent = on ? 'Açık' : 'Kapalı';
        sb.classList.toggle('on', on); sb.setAttribute('aria-checked', String(on));
      });
      // laboratuvar ortamı: oda / yalnızca masa (bilgisayarda ve etkileşimli tahtada görünür)
      const roomBtn = U.$('#btn-room');
      if (roomBtn && T.Lab.canRoom) {
        const paintRoom = () => {
          roomBtn.querySelector('.sm-val').textContent = T.Lab.roomOn ? 'Oda' : 'Yalnızca masa';
          roomBtn.querySelector('.sm-lbl').textContent = T.Lab.roomOn ? 'Oda' : 'Masa';
          roomBtn.classList.toggle('on', T.Lab.roomOn);
          roomBtn.title = T.Lab.roomOn ? 'Yalnızca masayı göster (yavaş bilgisayarlar için)' : 'Laboratuvar odasını göster';
        };
        roomBtn.hidden = false;
        roomBtn.addEventListener('click', async () => {
          const want = !T.Lab.roomOn;
          roomBtn.disabled = true;
          const on = await T.Lab.setRoom(want);
          roomBtn.disabled = false;
          if (want && !on) U.toast('Oda yüklenemedi. İnternet bağlantını kontrol et.');
          paintRoom();
        });
        paintRoom();
      }
      // 2B görünümden 3B'ye dönüş (sayfa yeniden açılır, ilerleme korunur). 3B'deyken Ayarlar'da görünmez
      const vBtn = U.$('#btn-gorunum'), iki = T.Iki.on;
      vBtn.querySelector('.sm-ic').textContent = '3B';
      vBtn.querySelector('.sm-lbl').textContent = '3B aç'; vBtn.hidden = !iki;
      vBtn.title = '3B görünüme geç';
      const cevir = () => {
        const suruyor = this.current === 1 && ['pouring', 'reacting', 'done'].includes(T.Lab.state) && !S.data.done[1];
        if (!suruyor) { T.Iki.sec(false); return; }
        const close = U.modal(U.h('div', null, U.h('h2', { text: 'Görünüm değişsin mi?' }), U.h('p', { text: 'Süren deney baştan başlar. Yazdığın not durur.' }),
          U.h('div.modal-actions', null, U.h('button.btn.ghost', { text: 'Vazgeç', onclick: () => close() }), U.h('button.btn.primary', { text: 'Değiştir', onclick: () => T.Iki.sec(false) }))));
      };
      vBtn.addEventListener('click', cevir);
      const chip = U.$('#iki-chip');
      chip.hidden = !iki;
      chip.addEventListener('click', cevir);
      // ⚙ ayarlar menüsü: tema / ses yerinde değişir, menü açık kalır; diğerleri menüyü kapatır
      const setBtn = U.$('#btn-settings'), menu = U.$('#settings-menu');
      const openMenu = (open) => {
        menu.classList.toggle('hidden', !open);
        setBtn.classList.toggle('on', open);
        setBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      };
      setBtn.addEventListener('click', (e) => { e.stopPropagation(); openMenu(menu.classList.contains('hidden')); });
      menu.addEventListener('click', (e) => {
        const it = e.target.closest('.sm-item');
        if (it && (it.id === 'btn-help' || it.id === 'btn-restart' || it.id === 'btn-guide-sm')) openMenu(false);
      });
      document.addEventListener('pointerdown', (e) => { if (!menu.classList.contains('hidden') && !e.target.closest('.settings-wrap')) openMenu(false); });
      document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !menu.classList.contains('hidden')) { openMenu(false); setBtn.focus(); } });
      U.$('#btn-help').addEventListener('click', () => this.help());
      // 🏠 ana sayfa: giriş sayfasını yeniden açar (üst bardaki düğme ve logo)
      U.$('#btn-home').addEventListener('click', () => this.home());
      const brand = U.$('#topbar .brand');
      if (brand) { brand.style.cursor = 'pointer'; brand.title = 'Ana sayfa'; brand.addEventListener('click', () => this.home()); }
      // ⚙ menüsündeki “Rehber” de aynı rehber menüsünü açar (aşama adının yanındaki “?” ile aynı)
      U.$('#btn-guide-sm').addEventListener('click', () => setTimeout(() => T.Guide.toggleMenu(true), 0));
      U.$('#btn-restart').addEventListener('click', () => {
        // kompakt onay: hangi deneyin sıfırlanacağı, neyin silinip neyin kalacağı
        const rx = S.data.reaction && T.REACTIONS[S.data.reaction];
        const close = U.modal(U.h('div.rs', null,
          U.h('div.rs-hd', null, U.h('span.rs-ic', { 'aria-hidden': 'true', text: '↺' }),
            U.h('h2', { text: rx ? 'Bu deneyi baştan başlat?' : 'Baştan başla?' })),
          rx ? U.h('div.rs-rx', null, U.h('small', { text: 'Üzerinde çalıştığın deney' }), U.h('b', { text: rx.name })) : null,
          U.h('ul.rs-list', null,
            U.h('li.x', { html: '<i aria-hidden="true">✕</i><span>' + (rx ? 'Bu deneyde 7 aşamada yaptıkların silinir: gözlem, modeller, cevaplar.' : 'Aşamalardaki ilerlemen silinir.') + '</span>' }),
            U.h('li.k', { html: '<i aria-hidden="true">✓</i><span>Tamamladığın deneyler ve ayarların kalır.</span>' })),
          U.h('div.modal-actions', null,
            U.h('button.btn.ghost', { text: 'Vazgeç', onclick: () => close() }),
            U.h('button.btn.rs-go', { text: 'Sıfırla', onclick: () => { close(); S.reset(); T.Lab.resetSafety(); T.Lab.setReaction(null); T.Stage1.passed = false; U.$('#obs-feedback').classList.add('hidden'); this.renderStepper(); this.go(1, true); } }))), { cls: 'rs-card' });
      });
      U.$('#btn-to-lab').addEventListener('click', () => this.peekLab(true));
      // deney şeridindeki ⚗ (üstteki ve alt şeritteki kopyası)
      document.addEventListener('click', (e) => { if (e.target.closest('.ws-rx .rx-lab')) this.peekLab(true); });
      // yatayda şerit alt düğme şeridine girer: aşama içeriği ya da yön değişince yeniden yerleştir
      let rxT = 0;
      const rxLater = () => { clearTimeout(rxT); rxT = setTimeout(() => this.placeRx(), 60); };
      new MutationObserver(rxLater).observe(U.$('#ws-body'), { childList: true, subtree: true });
      window.addEventListener('resize', rxLater);
      document.addEventListener('keydown', (e) => { if (e.key === 'Escape') U.closeModal(); });
      window.addEventListener('pointerdown', () => { T.Audio.init(); T.Audio.resume(); }, { once: true });
    },
    help(first) {
      const d = S.data, done = d.done || {};
      const cur = d.reaction ? (this.current || 1) : 0;
      // yedi aşama: ilerleme halkası + ikonlu liste; renkler evreyi gösterir
      // (Keşfet = makroskobik turuncu, Modelini oluştur = tanecik mavi, Bağla = sembolik mor, Eleştir = kırmızı)
      const IC = {
        1: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
        2: '<circle cx="12" cy="12" r="1.6"/><ellipse cx="12" cy="12" rx="10" ry="4"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(120 12 12)"/>',
        3: '<path d="M12 3v18M7 21h10M5 7h14"/><path d="M5 7l-3 6a3 3 0 0 0 6 0L5 7ZM19 7l-3 6a3 3 0 0 0 6 0l-3-6Z"/>',
        4: '<path d="M9 3h6M10 3v6L4.5 18.5A1.7 1.7 0 0 0 6 21h12a1.7 1.7 0 0 0 1.5-2.5L14 9V3"/><path d="M7 15h10"/>',
        5: '<path d="M12 4 3.5 19h17L12 4Z"/><circle cx="12" cy="4" r="1.6"/><circle cx="3.5" cy="19" r="1.6"/><circle cx="20.5" cy="19" r="1.6"/>',
        6: '<path d="M4 8h14l-3-3M20 16H6l3 3"/>',
        7: '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.8-3.8a6 6 0 0 1-7.9 7.9l-6.9 6.9a2.1 2.1 0 0 1-3-3l6.9-6.9a6 6 0 0 1 7.9-7.9l-3.8 3.8Z"/>'
      };
      const PH = [0, 1, 2, 2, 2, 3, 3, 4];
      const R = 62, L = 2 * Math.PI * R, GAP = 6, SEG = L / 7 - GAP;
      const arcs = S.STAGES.map((s, i) => {
        const n = s.n, on = done[n] || n === cur;
        return `<circle class="wl-ph${PH[n]}${on ? ' on' : ''}${n === cur ? ' cur' : ''}" cx="75" cy="75" r="${R}" stroke-dasharray="${SEG.toFixed(2)} ${(L - SEG).toFixed(2)}" stroke-dashoffset="${(-i * (SEG + GAP)).toFixed(2)}"/>`;
      }).join('');
      const items = S.STAGES.map((s) => {
        const n = s.n, c = n === cur, ok = done[n] && !c;
        const ico = ok ? '✓' : `<svg viewBox="0 0 24 24" aria-hidden="true">${IC[n]}</svg>`;
        return `<li class="wl-ph${PH[n]}${c ? ' cur' : ok ? ' done' : ''}"><span class="wl-ib">${ico}</span><span>${s.short}</span></li>`;
      }).join('');
      const mid = cur ? `<b>${cur}</b><span>/ 7 aşama</span>` : '<b>7</b><span>aşama</span>';
      const sub = cur ? `Kaldığın yer: ${S.STAGES[cur - 1].short}` : 'Her tepkimede aynı yol';
      // giriş sayfasında “Nasıl çalışır?” turu (rehber burada tanıtılır; aşamalarda adın yanındaki “?”)
      const secRight = first ? '<button class="wl-tour" id="wl-tour" type="button"><span aria-hidden="true">🎓</span> Nasıl çalışır? <small>· 1 dk</small></button>' : `<span>${sub}</span>`;
      const stepsHtml = `<div class="wl-sec"><b>Etkinlik aşamaları</b>${secRight}</div>
              <div class="wl-prog" aria-label="Yedi aşama${cur ? ', şu an ' + cur + '. aşama' : ''}">
                <div class="wl-ring" aria-hidden="true"><svg viewBox="0 0 150 150">${arcs}</svg><div class="wl-ring-mid">${mid}</div></div>
                <ol class="wl-plist">${items}</ol>
              </div>`;
      const head = `
          <header class="wl-head">
            <div class="wl-mark" aria-hidden="true"><span></span><span></span><span></span></div>
            <div class="wl-tt">
              <div class="wl-kicker">${first ? 'Hoş geldin, araştırmacı' : 'Yardım'} · Etkileşimli kimya laboratuvarı</div>
              <h2>Tepkimenin Üç Yüzü</h2>
            </div>
            ${first ? '<button class="btn primary wl-start" id="help-ok" type="button"></button>' : ''}
          </header>`;
      const left = `
              <div class="wl-hook">
                <h3 class="wl-q">Maddeler karıştığında <em>kimyasal tepkime gerçekleştiğini</em> nasıl anlarız?</h3>
                <p class="wl-lead">Bazı maddeler karıştırıldığında kimyasal tepkime gerçekleşir, bazıları yalnızca karışır. Gözlemlerini tanecik modeli ve denklemle ilişkilendir.</p>
              </div>
              <div class="wl-levels" aria-label="Bir tepkimenin üç yüzü">
                <div class="wl-lv macro"><em>Ne görüyorum?</em><i>👁</i><b>Makroskobik</b><small>Gaz çıkışı, çökelek oluşumu, sıcaklık değişimi, renk değişimi</small></div>
                <div class="wl-lv micro"><em>Neden oluyor?</em><i>⚛</i><b>Tanecik</b><small>Atom, iyon, molekül</small></div>
                <div class="wl-lv sym"><em>Nasıl yazarım?</em><i>✎</i><b>Sembolik</b><small>Formül ve denklem</small></div>
              </div>
              <p class="wl-ev"><span aria-hidden="true">🔍</span> Bu göstergeleri diğer gözlem ve verilerle birlikte yorumlarız.</p>
              <div class="wl-note"><i aria-hidden="true">⚖️</i><span><b>Tek büyük fikir:</b> Kimyasal tepkimelerde <b>atom türleri</b> ve <b>her türün toplam atom sayısı</b> korunur. Atomlar farklı biçimlerde bir araya gelerek yeni kimyasal türler oluşturabilir. <b>Toplam elektriksel yük</b> de korunur.</span></div>`;
      // ⚙ Yardım: aynı içerik kart olarak (liste yok, aşamalar sağda)
      if (!first) {
        U.modal(`<div class="wl">${head}<div class="wl-grid"><div class="wl-col">${left}</div><div class="wl-col">${stepsHtml}</div></div></div>`, { cls: 'welcome' });
        return;
      }
      // giriş sayfası: sağda madde çifti (tepkime) seçimi
      const comp = d.completedReactions || {};
      const list = T.REACTION_LIST.map((r, i) => `
                <li data-id="${r.id}" class="${r.id === d.reaction ? 'on' : ''}${comp[r.id] ? ' done-mark' : ''}" tabindex="0" role="button" style="--i:${i}">
                  <span class="r-no">${String(r.no).padStart(2, '0')}</span>
                  <div class="r-main"><div class="r-name">${r.name}</div>
                    <div class="r-pair"><span class="r-chip">${r.fixed.solid ? 'katı' : 'çözelti'}</span><span class="r-plus">+</span><span class="r-chip">çözelti</span>${r.virtual ? '<span class="r-virt">Yalnızca sanal deney</span>' : ''}${r.id === d.reaction ? `<span class="wl-badge">Devam ediyor · Aşama ${cur}</span>` : ''}</div></div>
                  <span class="r-go" aria-hidden="true">›</span></li>`).join('');
      const nDone = Object.keys(comp).filter((k) => comp[k]).length;
      const right = `
              <div class="wl-pick">
                <h3>Hangi iki maddeyi karıştıracaksın?</h3>
                <p>Bir madde çifti seç; laboratuvarda deneyi sen yapacaksın.</p>
                <label class="rp-search"><span aria-hidden="true">⌕</span><input type="search" placeholder="Madde ara… (ör. asit, karbonat)" aria-label="Madde ara"></label>
                <ul class="wl-rlist">${list}</ul>
                <p class="wl-rempty" hidden>Bu aramayla eşleşen tepkime yok.</p>
                <div class="wl-pnote">${T.REACTION_LIST.length} tepkime · ${nDone ? `<b>${nDone} tamamlandı</b>` : 'Seçimi sonra laboratuvarda da değiştirebilirsin'}</div>
              </div>`;
      // giriş sayfası: kart değil, tam ekran sayfa (laboratuvar arkada hazır bekler)
      const old = document.getElementById('intro');
      if (old) old.remove();
      const page = document.createElement('section');
      page.id = 'intro';
      page.setAttribute('aria-label', 'Giriş');
      page.innerHTML = `${head}<div class="wl wl-page"><div class="wl-body"><div class="wl-grid"><div class="wl-col">${left}${stepsHtml}</div><div class="wl-col">${right}</div></div></div></div>`;
      document.body.appendChild(page);
      document.documentElement.classList.add('intro-on');
      const ok = U.$('#help-ok', page);
      let sel = d.reaction || null;
      const paint = () => {
        U.$$('.wl-rlist li', page).forEach((li) => li.classList.toggle('on', li.dataset.id === sel));
        const cont = !!sel && sel === d.reaction;
        // başlangıç mavi, devam yeşil: turuncu yalnızca güvenlik uyarısına kalır
        ok.classList.toggle('is-cont', cont);
        ok.classList.toggle('is-new', !cont);
        ok.innerHTML = cont ? `<span aria-hidden="true">▶</span> <span class="wl-sl">Devam et · </span>Aşama ${cur}`
          : sel ? '<span aria-hidden="true">🧪</span> <span class="wl-sl">Bu tepkimeyle </span>Başla' : '<span aria-hidden="true">🧪</span> Başla';
      };
      const pick = (li) => { sel = li.dataset.id; paint(); try { T.Audio.click(); } catch (e) { /* ses yok */ } };
      U.$$('.wl-rlist li', page).forEach((li) => {
        li.addEventListener('click', () => pick(li));
        li.addEventListener('dblclick', () => ok.click());
        li.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (li.dataset.id === sel) ok.click(); else pick(li); } });
      });
      const q = U.$('.rp-search input', page);
      q.addEventListener('input', () => {
        const v = U.normTR(q.value.trim());
        let n = 0;
        U.$$('.wl-rlist li', page).forEach((li) => {
          const r = T.REACTIONS[li.dataset.id];
          const hit = !v || U.normTR(r.name + ' ' + r.fixed.name + ' ' + r.added.name).includes(v);
          li.hidden = !hit; if (hit) n++;
        });
        U.$('.wl-rempty', page).hidden = n > 0;
      });
      paint();
      const onLi = U.$('.wl-rlist li.on', page);
      // seçili tepkime listede görünsün (yalnızca liste kendi içinde kayıyorsa; sayfayı kaydırma)
      const rl = U.$('.wl-rlist', page);
      if (onLi && rl.scrollHeight > rl.clientHeight + 2) {
        const off = onLi.getBoundingClientRect().top - rl.getBoundingClientRect().top;
        if (off + onLi.offsetHeight > rl.clientHeight) rl.scrollTop = off - 8;
      }
      ok.focus({ preventScroll: true });
      U.$('#wl-tour', page).addEventListener('click', () => T.Guide.homeTour());
      ok.onclick = () => {
        document.documentElement.classList.remove('intro-on');
        page.classList.add('out');
        setTimeout(() => page.remove(), 360);
        try { T.Audio.init(); T.Audio.resume(); } catch (e) { /* ses yok */ }
        // başka bir tepkime seçildiyse 1. aşamada o tepkimeyi kur (ilerleme varsa onay sorulur)
        if (sel && sel !== d.reaction) {
          if (this.current !== 1) this.go(1, true);
          T.Stage1.choose(sel);
        }
      };
    },
    /** 🏠 Ana sayfa: giriş sayfasını yeniden aç (ilerleme korunur) */
    home() {
      U.closeModal();
      this.help(true);
    },    renderStepper() {
      const nav = U.$('#stepper');
      nav.innerHTML = '';
      const d = S.data;
      S.STAGES.forEach((s) => {
        const locked = s.n > d.maxStage;
        const b = U.h('button.step', { type: 'button', 'data-ad': s.n + '. ' + s.short, 'aria-label': s.n + '. aşama: ' + s.short + (locked ? ', kilitli' : d.done[s.n] ? ', tamamlandı' : ''), 'aria-current': s.n === this.current ? 'step' : false },
          U.h('span.num', { text: d.done[s.n] ? '✓' : String(s.n) }), U.h('span.lbl', { text: s.short }));
        if (d.done[s.n]) b.classList.add('done');
        if (s.n === this.current) b.classList.add('active');
        if (locked) b.classList.add('locked');
        // etkin aşamada küçük “?”: o aşamanın rehber menüsünü açar
        if (s.n === this.current) b.appendChild(U.h('span.step-q', { text: '?', title: 'Bu aşamanın rehberi', 'aria-hidden': 'true' }));
        b.addEventListener('click', (e) => {
          if (e.target.closest('.step-q')) { e.preventDefault(); e.stopPropagation(); T.Guide.toggleMenu(); return; }
          if (this._stepHeld) { this._stepHeld = false; return; } // basılı tutup adı okudu: aşama değişmez
          if (locked) { U.toast('🔒 ' + s.n + '. aşama (' + s.short + '), önceki aşamalar tamamlanınca açılır.'); return; }
          this.go(s.n);
        });
        nav.appendChild(b);
      });
      U.$('#stage-counter').textContent = `Aşama ${this.current || 1}/7`;
      this.fitStepper();
    },
    /** Adların hepsi sığmıyorsa yalnız numaralar/işaretler ve etkin aşamanın tam adı kalır (kırpma ve kaydırma olmaz).
        Gizli adlar: fareyle üstüne gelince, klavye odağında ve dokunup basılı tutunca balonda görünür. */
    fitStepper() {
      const nav = U.$('#stepper');
      nav.classList.remove('dar');
      if (nav.scrollWidth > nav.clientWidth + 1) nav.classList.add('dar');
      if (this._stepRo) return;
      let w = nav.clientWidth, timer = 0;
      this._stepRo = new ResizeObserver(() => { if (nav.clientWidth !== w) { w = nav.clientWidth; this.fitStepper(); } });
      this._stepRo.observe(nav);
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => this.fitStepper());
      const tip = U.h('div.step-tip', { role: 'tooltip', hidden: true });
      document.body.appendChild(tip);
      const hide = () => { clearTimeout(timer); tip.hidden = true; };
      const show = (b) => {
        const l = b.querySelector('.lbl');
        if (l && l.offsetWidth) { hide(); return; } // adı zaten yazıyor
        tip.textContent = b.dataset.ad; tip.hidden = false;
        const r = b.getBoundingClientRect(), tw = tip.offsetWidth;
        tip.style.left = U.clamp(r.left + r.width / 2 - tw / 2, 6, window.innerWidth - tw - 6) + 'px';
        tip.style.top = r.bottom + 7 + 'px';
      };
      const at = (e) => e.target.closest && e.target.closest('.step');
      nav.addEventListener('pointerover', (e) => { if (e.pointerType === 'mouse' && at(e)) show(at(e)); });
      nav.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') hide(); });
      nav.addEventListener('focusin', (e) => { const b = at(e); if (b && b.matches(':focus-visible')) show(b); });
      nav.addEventListener('focusout', hide);
      nav.addEventListener('pointerdown', (e) => {
        this._stepHeld = false;
        const b = at(e);
        if (!b || e.pointerType === 'mouse') { hide(); return; }
        clearTimeout(timer);
        timer = setTimeout(() => { this._stepHeld = true; show(b); }, 350);
      });
      const up = (e) => { if (e.pointerType === 'mouse') return; clearTimeout(timer); if (!tip.hidden) timer = setTimeout(hide, 1500); };
      nav.addEventListener('pointerup', up);
      nav.addEventListener('pointercancel', up);
      nav.addEventListener('contextmenu', (e) => { if (this._stepHeld) e.preventDefault(); });
    },
    go(n, force) {
      const d = S.data;
      if (!force && n > d.maxStage) { U.toast('🔒 Önce bu aşamayı tamamla.'); return; }
      if (n > 1 && !d.reaction) n = 1;
      const prev = this.stages[this.current];
      if (prev && prev.leave) prev.leave();
      if (T.notes) T.notes.off();
      if (T.Viewer && T.Viewer.ready) T.Viewer.clear();
      this.task(null);
      this.current = n;
      this.stageCap();
      d.stage = n; S.save();
      this.peekLab(false);
      if (n === 1) {
        U.$('#workspace').classList.add('hidden');
        U.$('#model-canvas').style.display = 'none';
        T.Stage1.enter();
      } else {
        T.Stage1.leave();
        T.Lab.setPaused(true);
        U.$('#workspace').classList.remove('hidden');
        U.$('#model-canvas').style.display = '';
        T.Viewer.init(U.$('#model-canvas'));
        const m = META[n];
        U.$('#ws-kicker').textContent = `Aşama ${n}/7 — ${S.STAGES[n - 1].short}`;
        U.$('#ws-title').textContent = S.STAGES[n - 1].short;
        U.$('#ws-sub').textContent = m.sub;
        U.$('#ws-head').classList.remove('show-title');
        this.reactionChip(S.reaction);
        const body = U.$('#ws-body');
        body.innerHTML = '';
        this.stages[n].enter(body);
        if (n > 2) T.mountNotes(S.reaction, n); // "Model hakkında" bütün tanecik modellerinde (2. aşama kendi kurar)
      }
      this.renderStepper();
      if (T.Guide) T.Guide.onStage(n);
    },
    /** Başlığın sağındaki tepkime etiketi: ekranda o an çalışılan tepkime.
        6. aşama (görevler başka tepkimelerle) ve 7. aşama (arkadaşının modeli) kendi tepkimesini yazar. */
    reactionChip(r, title) {
      const el = U.$('#ws-reaction');
      el.textContent = r ? r.name : '';
      // gerçek ortamda yapılmayacak deney (kurşun, derişik amonyak) her aşamada işaretli kalır
      if (r && r.virtual) el.appendChild(U.h('span.r-virt', { text: 'Yalnızca sanal deney' }));
      el.title = r ? (title || 'Seçtiğin tepkime') : '';
      this.rxStrip(r, title);
    },
    /** Telefonda deney şeridi: kap simgeli madde adları + laboratuvara bak düğmesi.
        Dikeyde kartın tepesinde; yatayda yükseklik dar olduğundan alt düğme şeridinin boş sol yanına bir kopyası konur. */
    rxStrip(r, title) {
      const top = U.$('#ws-rx');
      if (!top) return;
      const hex = (c) => '#' + ((c == null ? 0xeef3f8 : c) >>> 0).toString(16).padStart(6, '0');
      const parts = r ? r.name.split(' + ') : [];
      const cols = r ? [r.fixed && r.fixed.color, r.added && r.added.color] : [];
      this._rxHtml = r ? `<span class="rx-tx" title="${title || 'Seçtiğin tepkime'}">${parts.map((p, i) =>
        `<span class="rx-nm"><i class="rx-kp" style="--c:${hex(cols[i])}"></i>${p}${i < parts.length - 1 ? ' <span class="rx-pl">+</span>' : ''}</span>`).join('')}${r.virtual ? '<span class="r-virt">Yalnızca sanal deney</span>' : ''}</span>` +
        '<button type="button" class="rx-lab" title="Laboratuvara bak" aria-label="Laboratuvara bak"><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M9 2.8h6M10 2.8v6.4L4.5 18.6A1.7 1.7 0 0 0 6 21.2h12a1.7 1.7 0 0 0 1.5-2.6L14 9.2V2.8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg><span>Lab</span></button>' : '';
      top.innerHTML = this._rxHtml;
      top.hidden = !r;
      U.$$('#ws-body .ws-rx-foot').forEach((x) => x.remove());
      this.placeRx();
    },
    placeRx() {
      if (!this._rxHtml) return;
      const html = document.documentElement;
      const land = html.classList.contains('phone-l') && !html.classList.contains('phone-p');
      const foot = land && U.$('#ws-body .ws-footer');
      html.classList.toggle('rx-in-foot', !!foot);
      if (foot && !U.$('.ws-rx-foot', foot)) {
        const el = document.createElement('div');
        el.className = 'ws-rx ws-rx-foot';
        el.innerHTML = this._rxHtml;
        foot.insertBefore(el, foot.firstChild);
      }
    },
    /** Aşama tamamlandı: bir sonrakini aç */
    complete(n) {
      S.complete(n);
      this.renderStepper();
    },
    next() { this.go(Math.min(7, this.current + 1)); },
    /**
     * Görev şeridi: her aşamada sayfa başlığının altında aynı yerde duran tek görev cümlesi.
     * o: {text, hint?, step?:[i,n], target?: Element}  —  null: şeridi gizle
     * target verilirse o alan vurgu çerçevesiyle işaretlenir.
     * İsteğe bağlı: steps:{names:[…], i} (adım göstergesi), kind:'ok' (yeşil "tamamlandı" şeridi),
     * kicker (üst küçük yazı), actions:[Element] (şeridin sağındaki düğmeler).
     */
    /** Dikey telefonda görev şeridinin üst satırı: "Aşama 2/7 · Modelini oluştur" (görev yokken de görünür) */
    stageCap() {
      const n = this.current, el = U.$('#wt-stage'), box = U.$('#ws-task');
      if (!el || !box) return;
      el.textContent = n >= 2 ? `Aşama ${n}/7 · ${S.STAGES[n - 1].short}` : '';
      box.classList.toggle('st-on', n >= 2);
    },
    task(o) {
      const box = U.$('#ws-task');
      this.stageCap();
      box.classList.toggle('st-only', !o);
      if (this._taskTarget) {
        this._taskTarget.classList.remove('work-here');
        this._taskTarget.querySelectorAll(':scope > .here-tag, :scope > .ptitle > .here-tag').forEach((e) => e.remove());
        this._taskTarget = null;
      }
      if (!o) { box.classList.add('hidden'); this._taskKey = ''; return; }
      const ok = o.kind === 'ok';
      U.$('#wt-text').innerHTML = o.text;
      U.$('#wt-hint').innerHTML = o.hint || '';
      U.$('#wt-kick').textContent = o.kicker || 'Görevin';
      U.$('#wt-ic').textContent = ok ? '✓' : '🎯';
      U.$('#wt-step').textContent = o.step ? ' · ' + o.step[0] + ' / ' + o.step[1] : '';
      const bars = U.$('#wt-bars');
      bars.innerHTML = '';
      // tamamlanan görevin parçası yeşil, sıradaki mavi
      if (o.step) for (let i = 1; i <= o.step[1]; i++) bars.appendChild(U.h('i' + (i < o.step[0] || (ok && i === o.step[0]) ? '.done' : i === o.step[0] ? '.on' : '')));
      // adım göstergesi: ✓ biten · vurgulu etkin · soluk sıradaki
      const stEl = U.$('#wt-steps');
      stEl.innerHTML = '';
      if (o.steps) o.steps.names.forEach((nm, i) => {
        if (i) stEl.appendChild(U.h('span.ws-ar', { text: '→', 'aria-hidden': 'true' }));
        const cls = i < o.steps.i ? '.done' : i === o.steps.i ? '.on' : '';
        stEl.appendChild(U.h('span.ws-s' + cls, null, U.h('b', { text: i < o.steps.i ? '✓' : String(i + 1) }), nm));
      });
      const acts = U.$('#wt-acts');
      acts.innerHTML = '';
      (o.actions || []).forEach((b) => acts.appendChild(b));
      box.classList.toggle('ok', ok);
      box.classList.remove('hidden');
      // görev değişince şerit bir kez parlar (tamamlanınca yeşil nabız)
      const key = (o.step ? o.step.join('/') : '') + '|' + (o.kind || '') + '|' + o.text;
      if (key !== this._taskKey) {
        this._taskKey = key;
        box.classList.remove('flash'); void box.offsetWidth; box.classList.add('flash');
      }
      const t = o.target;
      // hedef henüz sayfaya eklenmediyse bir sonraki karede yeniden dene
      if (t && !t.isConnected && !o._retry) { requestAnimationFrame(() => { if (this._taskKey === key) this.task(Object.assign({}, o, { _retry: true })); }); return; }
      if (t && t.isConnected) {
        // yalnızca vurgu çerçevesi; "Burada çalış" etiketi kaldırıldı
        t.classList.add('work-here');
        this._taskTarget = t;
      }
    },
    /** Çalışma kartından laboratuvara göz at */
    peekLab(on) {
      let btn = U.$('#peek-back');
      if (!on) { if (T.PeekEv) T.PeekEv.hide(); if (btn) btn.remove(); if (this.current > 1) { U.$('#workspace').classList.remove('hidden'); U.$('#model-canvas').style.display = ''; T.Lab.setPaused(true); } return; }
      U.$('#workspace').classList.add('hidden');
      U.$('#model-canvas').style.display = 'none';
      T.Lab.setPaused(false);
      T.Lab.setView('close');
      btn = U.h('button.btn.primary#peek-back', { text: '← Aşamaya dön', style: { position: 'fixed', left: '50%', bottom: '18px', transform: 'translateX(-50%)', zIndex: 70 } });
      btn.addEventListener('click', () => this.peekLab(false));
      document.body.appendChild(btn);
      if (T.PeekEv) T.PeekEv.show();
    }
  };
  T.App = App;
  window.addEventListener('DOMContentLoaded', () => App.start());
})(window.TUY);
