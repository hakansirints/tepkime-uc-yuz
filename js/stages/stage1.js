/* AŞAMA 1 — Makroskobik gözlem: deneyi yap, gördüğünü kendi cümlenle yaz. */
(function (T) {
  'use strict';
  const U = T.U, S = T.State;

  const Stage1 = {
    built: false,
    build() {
      if (this.built) return;
      this.built = true;
      const list = U.$('#reaction-list');
      T.REACTION_LIST.forEach((r, i) => {
        const li = U.h('li', { 'data-id': r.id, tabindex: 0, role: 'button', style: { '--i': i } },
          U.h('span.r-no', { text: String(r.no).padStart(2, '0') }),
          U.h('div.r-main', null,
            U.h('div.r-name', { text: r.name }),
            // ad iki maddeyi zaten içerir; altta yalnızca kaplardaki hâlleri kısa etiketle gösterilir
            U.h('div.r-pair', null,
              U.h('span.r-chip', { title: 'Büyük beher: ' + r.fixed.name, text: r.fixed.solid ? 'katı' : 'çözelti' }),
              U.h('span.r-plus', { text: '+' }),
              U.h('span.r-chip', { title: 'Küçük beher: ' + r.added.name, text: 'çözelti' }),
              r.virtual ? U.h('span.r-virt', { text: 'Yalnızca sanal deney' }) : null)),
          U.h('span.r-go', { 'aria-hidden': 'true', text: '›' }));
        li.dataset.q = U.normTR(r.name + ' ' + r.fixed.name + ' ' + r.added.name);
        li.addEventListener('click', () => this.choose(r.id));
        li.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); this.choose(r.id); } });
        list.appendChild(li);
      });
      // arama
      const q = U.$('#rp-q');
      q.addEventListener('input', () => {
        const v = U.normTR(q.value.trim());
        let n = 0;
        U.$$('#reaction-list li').forEach((li) => { const ok = !v || li.dataset.q.includes(v); li.hidden = !ok; if (ok) n++; });
        U.$('#rp-empty').hidden = n > 0;
      });
      // aç / topla
      U.$('#rp-toggle').addEventListener('click', () => this.setPanel(!this.panelOpen));
      document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && this.panelOpen && S.data.reaction && !U.$('#lab-ui').classList.contains('hidden')) this.setPanel(false); });
      window.addEventListener('resize', () => { if (!this.panelOpen) this.measurePanel(); });
      U.$('#btn-pour').addEventListener('click', () => { if (T.Lab.pour()) T.Audio.click(); });
      U.$('#btn-reset-exp').addEventListener('click', () => {
        if (!S.data.done[1]) { S.data.tLast = ''; S.save(); }
        T.Lab.resetExperiment();
        this.refresh();
      });
      const ta = U.$('#obs-text');
      ta.addEventListener('input', () => {
        S.data.observation = ta.value;
        S.save();
        // yazdıkça: anlaşılan ölçüt maviye döner (doğruluğu Kontrol et söyler)
        clearTimeout(this._lv); this._lv = setTimeout(() => this.live(), 200);
        if (this.passed) { this.passed = false; this.setMainButton(); }
        U.$('#btn-check-obs').disabled = !this.canCheck();
      });
      // sıcaklık kaydı: dökmeden önce ilk, tepkime bitince son değer termometreden okunur (±0,1 °C)
      const nv = U.$('#nt-val');
      nv.addEventListener('input', () => {
        const v = nv.value.replace(/[^\d.,-]/g, '').replace(/\./g, ',');
        if (v !== nv.value) nv.value = v;
        this.tempError('');
      });
      // sıcaklık kutusuna tıklanınca (ya da Tab ile gelinince) termometre yakın görünüme geçer; kaydedince geri döner
      let tabKey = false;
      document.addEventListener('keydown', (e) => { tabKey = e.key === 'Tab'; }, true);
      const thermoNear = () => { if (this.needTemp() && !nv.disabled && T.Lab.reaction && !T.Lab.thermoZoom) T.Lab.toggleThermo(true); };
      nv.addEventListener('pointerdown', thermoNear);
      nv.addEventListener('focus', () => { if (tabKey) thermoNear(); });
      U.$('#nt-card').addEventListener('submit', (e) => { e.preventDefault(); this.saveTemp(); });
      // ✓ düğmesine basılırken sayı kutusu odağı kaybetmesin: telefonda klavye açıkken (m-typing) odak kalkınca
      // düzen o anda değişiyor, düğme yer değiştiriyor ve dokunuş boşa gidiyordu (kayıt yapılmıyordu)
      U.$('#nt-save').addEventListener('mousedown', (e) => { if (document.activeElement === nv) e.preventDefault(); });
      U.$('#btn-check-obs').addEventListener('click', () => this.onMainButton());
      T.Lab.on('state', (st) => { this.refresh(); if (st === 'idle' || st === 'ready') this.timer('hide'); });
      T.Lab.on('done', () => {
        this.timer('done');
        if (document.activeElement === ta) return; // not yazılırken imleç başka kutuya kaçmasın
        const ta2 = U.$(this.needTemp() ? '#nt-val' : '#obs-text');
        // dokunmatik ekranda klavye açılıp sahneyi kapatmasın
        if (!ta2.disabled && !matchMedia('(pointer: coarse)').matches) ta2.focus({ preventScroll: true });
      });
      T.Lab.on('mixStart', () => { U.$('#btn-pour').disabled = true; this.timer('start'); this.graph('start'); });
      T.Lab.on('state', (st) => { if (st === 'idle' || st === 'ready') this.graph('hide'); this.syncSafety(); });
      T.Lab.on('done', () => this.graph('draw'));
      T.Lab.on('temp', () => { if (U.$('#temp-graph').classList.contains('show')) this.drawGraph(); });
      // grafiği büyüt / küçült: kamera kapları kalan boş alana yeniden sığdırır
      const big = U.$('#tg-big');
      big.addEventListener('click', () => this.bigGraph());
      document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && U.$('#temp-graph').classList.contains('big')) this.bigGraph(false); });
      // güvenlik: ilk dökümden önce tek dokunuşla gözlük + eldiven
      T.Lab.beforePour = () => {
        if (T.Lab.safetyWorn()) {
          if (this._safePending) { this.safeModal(true); return false; }
          if (!this.needTemp()) return true;
          this.askTemp();
          return false;
        }
        if (this.wide()) {
          // geniş ekranda kart yok: çubuktaki "Tak" düğmesi dikkat çeker, takınca döküm başlar
          this._pourAfterWear = true;
          const w = U.$('#btn-wear-dock');
          w.classList.remove('pulse'); void w.offsetWidth; w.classList.add('pulse');
          U.toast('🥽🧤 Önce gözlük ve eldiveni tak.');
          return false;
        }
        this.safetyCard(true, true);
        return false;
      };
      U.$('#btn-wear').addEventListener('click', () => this.wear());
      U.$('#btn-wear-dock').addEventListener('click', () => this.wear());
      U.$('#sm-ok').addEventListener('click', () => this.safeModal(false));
      U.$('#btn-safe-info').addEventListener('click', () => this.safeModal(true, true));
      // onay kartı açıkken odak düğmede kalır; Esc yalnızca yeniden açılan notu kapatır
      U.$('#safe-modal').addEventListener('keydown', (e) => {
        if (e.key === 'Tab') { e.preventDefault(); U.$('#sm-ok').focus(); }
        if (e.key === 'Escape') { e.stopPropagation(); if (this._review) this.safeModal(false); }
      });
      T.Lab.on('safetyTap', () => this.wear());
      T.Lab.on('safety', () => this.syncSafety());
      if (T.Lab.safetyWorn() && T.Lab.safetyGear) T.Lab.safetyGear.visible = false;
      this.syncSafety();
      let rz;
      window.addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { this.graph('draw'); this.syncSafety(); this.placeSafety(); }, 120); });
      new MutationObserver(() => this.graph('draw')).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    },
    /* ---------- Güvenlik adımı ----------
       Cezalandırmaz, uyarı rengi kullanmaz: tek dokunuşluk bir alışkanlık adımı. Takılınca masadan
       kalkar ve alt çubukta 🥽🧤 simgesi olarak kalır. */
    safetyCard(show, wantPour) {
      const c = U.$('#safety-card');
      this._pourAfterWear = !!wantPour || (show && this._pourAfterWear);
      c.classList.toggle('hidden', !show);
      if (show) { this.placeSafety(); c.classList.remove('pop'); void c.offsetWidth; c.classList.add('pop'); }
    },
    /** Kart alt çubuğun hemen üstünde durur (çubuğun yüksekliği ipucu satırıyla değişir) */
    placeSafety() {
      const c = U.$('#safety-card'), dock = U.$('#lab-dock');
      if (c.classList.contains('hidden')) return;
      const top = dock.getBoundingClientRect().top;
      // çubuk yalnızca ekranın altındaysa üstüne otur (yatay telefonda çubuk sağ üstte: kart CSS'teki yerinde kalır)
      if (top > window.innerHeight / 2) c.style.bottom = Math.round(window.innerHeight - top + 8) + 'px';
      else c.style.bottom = '';
    },
    wear() {
      this._afterSafe = this._pourAfterWear;
      this._pourAfterWear = false;
      this._safePending = true; // onaylanana kadar adım Güvenlik'te kalır
      if (!T.Lab.safetyWorn()) { T.Lab.wearSafety(); T.Audio.click(); }
      this.safetyCard(false);
      // güvenlik notu açılır: öğrenci okuyup onaylayınca deney sürer (her deneyde bir kez)
      this.safeModal(true);
    },
    /** Güvenlik onay kartı. review: öğrenci ⚠ ile notu yeniden açtı (yalnızca "Kapat") */
    safeModal(show, review) {
      const m = U.$('#safe-modal');
      if (show) {
        const r = S.reaction, virt = !!(r && r.virtual);
        this._review = !!review;
        if (!review) this._safePending = true;
        U.$('#sm-title').textContent = (virt ? '🟣 ' : '⚠️ ') + this.safeLabel(r);
        if (r && r.conc) U.$('#sm-title').appendChild(U.h('span.sm-conc', { text: r.conc }));
        U.$('#sm-sub').textContent = review ? 'Bu deneyin güvenlik notu.' : 'Bu deneye başlamadan önce oku.';
        const parts = ((r && r.safety) || '').split(/(?<=\.)\s+/).filter(Boolean);
        const own = parts.filter((p) => /kendin yapma/i.test(p)), hz = parts.filter((p) => !/kendin yapma/i.test(p));
        const v = U.$('#safe-modal .sm-virt');
        v.hidden = !virt;
        v.textContent = own.join(' ') || 'Bu deneyi gerçek ortamda kendin yapma; yalnızca bu sanal ortamda incele.';
        const li = [['🥽', virt ? 'Gözlüğün ve eldivenin takıldı.' : 'Gözlüğün ve eldivenin takıldı. Gerçek laboratuvarda da deney boyunca çıkarma.', '']];
        hz.forEach((p, i) => li.push([i && /yüz|buhar|solu|gaz/i.test(p) ? '💨' : '⚠️', i ? p : `<b>${p}</b>`, 'hz']));
        if (!virt) li.push(['👩‍🏫', 'Gerçek laboratuvarda öğretmen gözetiminde çalış.', '']);
        U.$('#safe-modal .sm-list').innerHTML = li.map(([ic, t, c]) => `<li class="${c}"><i aria-hidden="true">${ic}</i><span>${t}</span></li>`).join('');
        U.$('#sm-ok').textContent = review ? 'Kapat' : '✓ Anladım, onaylıyorum';
        m.classList.remove('hidden'); m.classList.toggle('virt', virt);
        requestAnimationFrame(() => U.$('#sm-ok').focus({ preventScroll: true }));
        return;
      }
      if (m.classList.contains('hidden')) return;
      m.classList.add('hidden');
      if (this._review) { this._review = false; if (!U.$('#btn-safe-info').hidden) U.$('#btn-safe-info').focus({ preventScroll: true }); return; }
      if (!this._safePending) return;
      this._safePending = false;
      U.toast('🥽🧤 <b>Güvenlik onaylandı.</b> İyi deneyler!', 2600);
      this.syncSafety();
      const go = this._afterSafe; this._afterSafe = false;
      if (this.needTemp() === 'first') this.askTemp(true);
      else if (go && T.Lab.state === 'ready') setTimeout(() => { if (T.Lab.pour()) T.Audio.click(); }, 450);
    },
    /** Öğrencinin kendisinin yapmaması gereken deneyler yalnızca sanal olarak işaretlenir (reactions.js: virtual) */
    safeLabel(r) { return r && r.virtual ? 'Yalnızca sanal deney' : 'Gerçek laboratuvarda'; },
    wearText(r) { return 'Gözlüğünü ve uygun eldivenini tak.' + (r && r.virtual ? '' : ' Gerçek laboratuvarda öğretmen gözetiminde çalış.'); },
    /** Geniş ekran (masaüstü / tablet): güvenlik ayrı kart değil, deney akışının ilk adımı */
    wide() { return matchMedia('(min-width: 901px) and (min-height: 561px)').matches; },
    syncSafety() {
      const worn = T.Lab.safetyWorn();
      U.$('#safety-badge').hidden = !worn;
      U.$('#btn-safe-info').hidden = !(worn && !this._safePending && !!S.reaction);
      const want = !worn && !!S.reaction && T.Lab.state === 'ready' && !U.$('#lab-ui').classList.contains('hidden');
      const wide = this.wide();
      U.$('#btn-wear-dock').hidden = !(want && wide);
      U.$('#btn-pour').hidden = want && wide;
      if (want && !wide && U.$('#safety-card').classList.contains('hidden')) this.safetyCard(true);
      else if (!want || wide) this.safetyCard(false);
      this.flow();
    },
    /** Deney akışı: Güvenlik → Ölç → Aktar ve karıştır → İzle → Yaz (adım şeridi + çubuktaki açıklama) */
    flow() {
      const d = S.data, st = T.Lab.state, r = S.reaction;
      const worn = T.Lab.safetyWorn() && !this._safePending;
      const done = [worn, !!d.tFirst || !!d.done[1], ['reacting', 'done'].includes(st) || !!d.done[1], st === 'done' || !!d.done[1], !!d.done[1]];
      const cur = r ? done.indexOf(false) : -1;
      U.$$('#dock-flow li').forEach((li, i) => {
        li.classList.toggle('done', done[i]);
        li.classList.toggle('cur', i === cur);
        li.querySelector('i').textContent = done[i] ? '✓' : ['🥽', '🌡', '⤵', '👀', '✍️'][i];
      });
      const hint = U.$('#dock-hint'), wide = this.wide();
      // çubuk: adım halkası (1/5) + adım adı + tek cümle
      const ring = U.$('#dock-ring');
      ring.style.setProperty('--p', (cur >= 0 ? cur + 1 : r ? 5 : 0) * 20);
      ring.classList.toggle('s1', cur === 0);
      ring.classList.toggle('all', !!r && cur < 0);
      U.$('span', ring).textContent = cur >= 0 ? `${cur + 1}/5` : r ? '✓' : '–';
      const step = !r ? 'Başla' : cur >= 0 ? ['Güvenlik', 'Ölç', 'Aktar', 'İzle', 'Yaz'][cur] : 'Tamamlandı';
      let t;
      if (!r) t = 'Soldaki listeden bir madde çifti seç.';
      else if (!worn && st === 'ready') t = wide ? 'Gözlüğünü ve uygun eldivenini tak.' : this.wearText(r);
      else if (this.needTemp() === 'first') t = 'Termometredeki ilk sıcaklığı oku ve sağdaki deftere kaydet.';
      else if (st === 'ready') t = 'Küçük beherdeki çözeltiyi büyük behere aktar: ' + (T.Iki.on ? 'behere dokun' : 'beheri sürükle') + ' ya da düğmeye bas.';
      else if (st === 'pouring') t = 'Aktarılıyor… Karışımı ve termometreyi gözlemle.';
      else if (st === 'reacting') t = 'Karışım ve termometre değişiyor mu? Dikkatle izle.';
      else if (this.needTemp() === 'last') t = 'Termometredeki son sıcaklığı oku ve sağdaki deftere kaydet.';
      else if (st === 'done') t = 'Gördüklerini sağdaki deftere yaz. Tekrar izlemek için ↺ Yenile.';
      else t = 'Hazırlanıyor…';
      let h = `<b class="dh-s">${step}</b> ${t}`;
      // gerçek laboratuvar güvenlik notu: geniş ekranda onay kartında, dar ekranda çubukta ve güvenlik kartında
      const safe = r && r.safety && st === 'ready' ? r.safety : '';
      if (safe && !wide) h += `<span class="dock-safe${r.virtual ? ' virt' : ''}"><b>⚠️ ${this.safeLabel(r)}:</b> ${safe}</span>`;
      if (hint.innerHTML !== h) hint.innerHTML = h;
      // dar ekranda açıklama satırı yok: not güvenlik kartında, kart yoksa (gözlük takılıysa) bir kez bildirim olarak çıkar
      const scTxt = U.$('#safety-card .sc-txt span');
      const scH = this.wearText(r) + (r && r.virtual ? '<em class="r-virt">Yalnızca sanal deney</em>' : '') + (safe ? `<small class="sc-safe${r.virtual ? ' virt' : ''}">⚠️ <b>${this.safeLabel(r)}:</b> ${safe}</small>` : '');
      if (scTxt.innerHTML !== scH) scTxt.innerHTML = scH;
    },
    /* ---------- Canlı sıcaklık–zaman grafiği ----------
       Termometredeki sayıyı eğriye çevirir: "ısındı" gözlemi nicel kanıta dönüşür.
       x: gözlem süresi (hızlandırılmış saat, süre barıyla aynı), y: °C; kesik çizgi = başlangıç (oda) sıcaklığı. */
    graph(cmd) {
      const el = U.$('#temp-graph');
      if (cmd === 'hide') { clearInterval(this._gm); el.classList.remove('show'); return; }
      if (cmd === 'start') {
        el.classList.add('show');
        clearInterval(this._gm);
        this._gm = setInterval(() => {
          this.drawGraph();
          const s = T.Lab.sim;
          if (!s || T.Lab.state === 'done' || s.t > T.Lab.obsDuration() + 4) clearInterval(this._gm);
        }, 150);
      }
      if (el.classList.contains('show')) this.drawGraph();
    },
    bigGraph(on) {
      const g = U.$('#temp-graph'), b = U.$('#tg-big');
      on = on == null ? !g.classList.contains('big') : !!on;
      g.classList.toggle('big', on);
      b.textContent = on ? '⤡ Küçült' : '⤢ Büyüt';
      b.title = on ? 'Grafiği küçült' : 'Grafiği büyüt';
      b.setAttribute('aria-pressed', String(on));
      requestAnimationFrame(() => { this.drawGraph(); T.Lab._fr = null; if (T.Lab.reaction && T.Lab.state !== 'idle' && !T.Lab.controls.userMoved) T.Lab.autoView(); });
    },
    drawGraph() {
      const SPEED = T.Lab.TIME_SCALE, T0 = 22;
      const cv = U.$('#tg-canvas'), s = T.Lab.sim;
      // son nokta, termometrenin o anda gösterdiği ölçümdür (kayıt aralığı beklenmez)
      let log = (s && s.log) || [];
      if (log.length && s.t > log[log.length - 1][0] && s.t < T.Lab.obsDuration() + 4) log = log.concat([[s.t, T.Lab.thermo.temp]]);
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const W = cv.clientWidth, H = cv.clientHeight;
      if (!W || !H) return;
      if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
      const g = cv.getContext('2d');
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, W, H);
      const css = getComputedStyle(document.documentElement);
      const col = (n, f) => (css.getPropertyValue(n).trim() || f);
      const cText = col('--text', '#fff'), cMuted = col('--muted', '#999'), cLine = col('--line-strong', 'rgba(127,127,127,.35)');
      const now = log.length ? log[log.length - 1][1] : T.Lab.thermo.temp;
      // değer termometreden okunsun diye son sıcaklık kaydedilene kadar sayı burada yazmaz
      const open = !!S.data.tLast || !!S.data.done[1];
      U.$('#temp-graph .tg-now').textContent = open ? now.toFixed(1).replace('.', ',') + ' °C' : '';
      // eksen aralıkları: x tüm gözlem süresi; y başlangıç sıcaklığını ve ölçümleri kapsar
      const xMax = T.Lab.obsDuration() * SPEED;
      let lo = T0 - 1, hi = T0 + 1;
      log.forEach((p) => { lo = Math.min(lo, p[1] - 0.6); hi = Math.max(hi, p[1] + 0.6); });
      const span = hi - lo, step = span > 24 ? 10 : span > 10 ? 5 : span > 5 ? 2 : 1;
      lo = Math.floor(lo / step) * step; hi = Math.ceil(hi / step) * step;
      const fs = W < 220 ? 9 : 10;
      g.font = `600 ${fs}px ${col('--font', 'system-ui')}`;
      const L = fs * 2.6, R = 6, Tp = 5, B = fs + 7;
      const px = (x) => L + (x / xMax) * (W - L - R), py = (y) => Tp + (1 - (y - lo) / (hi - lo)) * (H - Tp - B);
      // ızgara + y etiketleri
      g.lineWidth = 1; g.strokeStyle = cLine; g.fillStyle = cMuted; g.textBaseline = 'middle'; g.textAlign = 'right';
      for (let y = lo; y <= hi + 1e-6; y += step) {
        const yy = Math.round(py(y)) + 0.5;
        g.globalAlpha = 0.55; g.beginPath(); g.moveTo(L, yy); g.lineTo(W - R, yy); g.stroke(); g.globalAlpha = 1;
        g.fillText(String(y), L - 4, yy);
      }
      // x etiketleri (dk:ss)
      g.textAlign = 'center'; g.textBaseline = 'alphabetic';
      // etiketler arası en az ~36 px kalsın
      const xs = [30, 60, 120, 300].find((v) => (W - L - R) / (xMax / v) >= 36) || 300;
      for (let x = 0; x <= xMax + 1e-6; x += xs) {
        const lbl = Math.floor(x / 60) + ':' + String(x % 60).padStart(2, '0');
        g.fillText(lbl, Math.min(W - R - 10, Math.max(L + 8, px(x))), H - 2);
      }
      // başlangıç (oda) sıcaklığı: kesik çizgi
      g.setLineDash([4, 4]); g.strokeStyle = cMuted; g.globalAlpha = 0.8;
      g.beginPath(); g.moveTo(L, py(T0)); g.lineTo(W - R, py(T0)); g.stroke();
      g.setLineDash([]); g.globalAlpha = 1;
      // ölçüm eğrisi
      if (log.length > 1) {
        g.strokeStyle = cText; g.lineWidth = 2; g.lineJoin = 'round'; g.lineCap = 'round';
        g.beginPath();
        log.forEach((p, i) => { const X = px(Math.min(xMax, p[0] * SPEED)), Y = py(p[1]); if (i) g.lineTo(X, Y); else g.moveTo(X, Y); });
        g.stroke();
      }
      if (log.length) {
        const p = log[log.length - 1];
        g.fillStyle = cText; g.beginPath(); g.arc(px(Math.min(xMax, p[0] * SPEED)), py(p[1]), 3, 0, Math.PI * 2); g.fill();
      }
      U.$('#tg-canvas').setAttribute('aria-label', open ? `Sıcaklık ${T0} °C'den ${now.toFixed(1).replace('.', ',')} °C'ye` : 'Sıcaklığın zamana göre değişimi');
    },
    enter() {
      this.build();
      U.$('#lab-ui').classList.remove('hidden');
      T.Lab.setPaused(false);
      const d = S.data;
      if (d.reaction && T.Lab.reaction !== T.REACTIONS[d.reaction]) T.Lab.setReaction(T.REACTIONS[d.reaction]);
      // deney yarıda kapatılmış: son sıcaklık, tepkime yeniden yapılınca kaydedilir
      if (!d.done[1] && d.tLast && T.Lab.state !== 'done') { d.tLast = ''; S.save(); }
      U.$('#obs-text').value = d.observation || '';
      this.passed = !!d.done[1];
      this.criteria(this.passed ? (d.obsTeacher ? 't' : 'o') : '', this.passed ? (d.obsTeacher ? 't' : 'o') : '');
      if (!this.passed) { this.checkedText = null; this.live(); }
      if (this.passed && d.obsTeacher) this.teacherNote();
      else if (this.passed) U.feedback(U.$('#obs-feedback'), 'ok', 'Gözlemin onaylandı', 'Bu aşamayı tamamladın. İstersen deneyi tekrar izleyebilirsin.');
      this.refresh();
      const st = T.Lab.state;
      if (st === 'done') this.timer('done'); else if (st === 'reacting' || (st === 'pouring' && T.Lab.sim && T.Lab.sim.started)) this.timer('start'); else this.timer('hide');
      if (st === 'done' && T.Lab.sim && T.Lab.sim.started) U.$('#temp-graph').classList.add('show');
      if (T.Lab.sim && T.Lab.sim.started) this.graph(st === 'done' ? 'draw' : 'start'); else this.graph('hide');
      this.syncSafety();
      U.$('#notebook').classList.remove('nb-glow');
    },
    leave() {
      U.$('#lab-ui').classList.add('hidden');
    },
    /* ---------- Model zamanı barı ----------
       Tepkimeyi değil, geçen model zamanını gösterir: "tepkime" demez, türüne dair ipucu vermez.
       Simülasyon hızlandırıldığı için saat ölçekli akar ve bu açıkça yazılır. */
    timer(cmd) {
      const SPEED = T.Lab.TIME_SCALE; // izlenen 1 sn = 12 sn model zamanı
      const el = U.$('#obs-timer');
      const fill = U.$('.ot-fill', el), time = U.$('.ot-time', el), lbl = U.$('.ot-lbl', el);
      const fmt = (s) => { s = Math.round(s); return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); };
      clearInterval(this._tm);
      let late = U.$('.ot-son', el);
      if (!late) { late = U.h('button.ot-son', { type: 'button', text: 'Sonucu göster' }); late.addEventListener('click', () => T.Lab.finishNow()); U.$('.ot-row', el).appendChild(late); }
      late.hidden = true;
      if (cmd === 'hide') { el.classList.remove('show', 'done'); return; }
      if (cmd === 'done') {
        const dur = T.Lab.obsDuration();
        fill.style.transform = 'scaleX(1)';
        time.textContent = fmt(Math.max(dur, (T.Lab.sim && T.Lab.sim.t) || 0) * SPEED);
        lbl.textContent = 'Model süresi doldu · defterine yaz';
        el.classList.add('show', 'done');
        U.$('#notebook').classList.remove('nb-glow'); void U.$('#notebook').offsetWidth; U.$('#notebook').classList.add('nb-glow');
        return;
      }
      // start
      el.classList.remove('done');
      el.classList.add('show');
      lbl.textContent = 'Model zamanı';
      const dur = T.Lab.obsDuration(), t0 = performance.now();
      const tick = () => {
        // yavaş cihazda gözlem gecikirse sonuç beklenmeden açılabilir
        if (late.hidden && T.Lab.state === 'reacting' && !T.Lab.pourAnim && performance.now() - t0 > (dur * 1.3 + 3) * 1000) late.hidden = false;
        const t = (T.Lab.sim && T.Lab.sim.t) || 0;
        fill.style.transform = `scaleX(${Math.min(0.985, t / dur)})`;
        time.textContent = fmt(t * SPEED);
      };
      tick();
      this._tm = setInterval(tick, 100);
    },
    choose(id) {
      const d = S.data;
      const closeView = () => { T.Lab.setView('close'); };
      if (d.reaction === id) { if (T.Lab.state === 'idle') T.Lab.setReaction(T.REACTIONS[id]); closeView(); this.setPanel(false); return; }
      const apply = () => {
        const keepCompleted = d.completedReactions;
        S.reset();
        S.data.completedReactions = keepCompleted;
        S.data.reaction = id;
        S.save();
        T.Lab.setReaction(T.REACTIONS[id]);
        U.$('#obs-text').value = '';
        this.criteria('', '');
        this.lastText = ''; this.checkedText = null; this.unsure = 0; this.misses = 0;
        U.$('#obs-feedback').classList.add('hidden');
        this.passed = false;
        this.tries = 0;
        closeView(); // tepkime seçilince deney düzeneğine yaklaş
        T.App.renderStepper();
        this.panelOpen = false;   // seçimden sonra kart yukarı toplanır
        this.refresh();
        T.Audio.click();
      };
      if (d.reaction && (d.done[1] || d.maxStage > 1)) {
        const close = U.modal(U.h('div', null,
          U.h('h2', { text: 'Tepkimeyi değiştir?' }),
          U.h('p', { text: 'Yeni bir tepkime seçersen bu tepkimedeki ilerlemen (model, testler) sıfırlanır ve 1. aşamadan başlarsın.' }),
          U.h('div.modal-actions', null,
            U.h('button.btn.ghost', { text: 'Vazgeç', onclick: () => close() }),
            U.h('button.btn.primary', { text: 'Evet, değiştir', onclick: () => { close(); apply(); } }))));
      } else apply();
    },
    /* ---------- Tepkime kartı: açık (liste) / toplanmış (seçilen maddeler) ---------- */
    syncPanel() {
      const r = S.reaction;
      if (!r) this.panelOpen = true;
      else if (this.panelOpen == null) this.panelOpen = false;
      // özet: seçilen iki madde
      const sum = U.$('#rp-summary');
      if (r && sum.dataset.id !== r.id) {
        sum.dataset.id = r.id;
        sum.innerHTML = `
          <span class="rs-item"><i>${r.fixed.solid ? '🪨' : '🧪'}</i><span><small>Büyük beher</small><b>${r.fixed.name}</b></span></span>
          <span class="rs-item"><i>⚗️</i><span><small>Küçük beher</small><b>${r.added.name}</b></span></span>${r.virtual ? '<span class="r-virt">Yalnızca sanal deney</span>' : ''}`;
      }
      this.applyPanel(false);
    },
    setPanel(open) {
      if (!S.reaction) open = true;
      if (open === this.panelOpen) return;
      this.panelOpen = open;
      this.applyPanel(true);
      if (open) {
        const on = U.$('#reaction-list li.on');
        if (on) setTimeout(() => on.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 260);
      }
    },
    applyPanel(animate) {
      const p = U.$('#reaction-panel'), r = S.reaction, open = this.panelOpen;
      const wasOpen = p.classList.contains('open');
      p.classList.toggle('open', open);
      p.classList.toggle('closed', !open);
      U.$('#rp-summary').hidden = open || !r;
      const tg = U.$('#rp-toggle');
      tg.hidden = !r;
      tg.setAttribute('aria-expanded', String(open));
      tg.title = open ? 'Listeyi kapat' : 'Tepkimeyi değiştir';
      tg.setAttribute('aria-label', tg.title);
      U.$('#rp-kicker').textContent = open ? 'Deney dolabı' : 'Seçilen maddeler';
      U.$('#rp-title').hidden = !open; // toplanınca başlık yerine seçilen maddeler görünür
      if (!open) this.measurePanel();
      if (open && !wasOpen && animate) {
        // kartlar sırayla belirir
        const list = U.$('#reaction-list');
        list.classList.remove('stagger'); void list.offsetWidth; list.classList.add('stagger');
      }
    },
    /** Toplanmış kartın yüksekliği: başlık + özet */
    measurePanel() {
      const p = U.$('#reaction-panel');
      const cs = getComputedStyle(p);
      const h = parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom) + U.$('.rp-head', p).offsetHeight + 10 + U.$('#rp-summary').offsetHeight;
      p.style.setProperty('--rp-ch', Math.ceil(h) + 'px');
    },
    /** Termometreden okunması gereken değer: 'first' (dökmeden önce), 'last' (tepkime bitince) ya da '' */
    needTemp() {
      const d = S.data, st = T.Lab.state;
      if (!S.reaction || d.done[1]) return '';
      if (st === 'ready' && !d.tFirst) return 'first';
      if (st === 'done' && !d.tLast) return 'last';
      return '';
    },
    syncTemps() {
      const d = S.data, need = this.needTemp(), card = U.$('#nt-card'), box = U.$('#nt-in');
      const changed = card.dataset.need !== need;
      card.dataset.need = need;
      // tek giriş satırı sırası gelen değeri ister; kaydedilenler ve sırası gelmeyen "son" değer altta çip olur
      [['first', d.tFirst, 'İlk'], ['last', d.tLast, 'Son']].forEach(([k, v, nm]) => {
        const c = U.$(`.nt-chip[data-t=${k}]`, card), on = need === k;
        const h = v ? `${nm} <b>${T.escapeHtml(v)} °C</b>` : on ? '' : k === 'last' ? 'Son · tepkimeden sonra' : '';
        if (c.innerHTML !== h) c.innerHTML = h;
        c.classList.toggle('ok', !!v);
        c.hidden = !h;
      });
      if (changed) {
        U.$('#nt-val').value = '';
        U.$('#nt-val').setAttribute('aria-label', (need === 'last' ? 'Son' : 'İlk') + ' sıcaklık, °C');
        U.$('#nt-step').textContent = need === 'last' ? '2/2' : '1/2';
        U.$('#nt-lbl').textContent = need === 'last' ? 'Son sıcaklık' : 'İlk sıcaklık';
        this.tempError('');
      }
      box.hidden = !need;
      const nt = U.$('#nt-note'), nk = d.tFirst && d.tLast ? [d.reaction, d.tFirst, d.tLast].join('|') : '';
      if (nt.dataset.k !== nk) {
        nt.dataset.k = nk;
        nt.innerHTML = nk ? `<p>${this.tempResult()}</p><details><summary><span>Model koşulları</span><span class="nt-short">Değerler model koşullarına aittir</span></summary><p class="nt-short">${this.tempResult()}</p><ul>${this.modelRules().map((x) => '<li>' + x + '</li>').join('')}</ul></details>` : '';
        const dt = U.$('details', nt);
        if (dt) dt.addEventListener('toggle', () => { if (dt.open) U.revealRange(U.$('#nt-note'), dt); });
        // açık "Model koşulları" dışına tıklanınca ya da Esc ile kapanır
        if (!this._ntOut) {
          const shut = (e) => { const x = U.$('#nt-note details[open]'); if (x && (e.type === 'keydown' ? e.key === 'Escape' : !x.contains(e.target))) x.open = false; };
          this._ntOut = shut; document.addEventListener('pointerdown', shut, true); document.addEventListener('keydown', shut);
        }
      }
      nt.hidden = !nk;
      card.hidden = !S.reaction || (!!d.done[1] && !d.tFirst && !d.tLast);
      U.$('#notebook').classList.toggle('nt-on', !!need);
      T.Lab.setReadThermo(!!need);
      this.syncLcd(!!need);
    },
    /** Defterdeki canlı termometre ekranı (yalnız telefonda görünür; CSS): 3B termometrenin ekran çiziminin aynısı */
    syncLcd(on) {
      const w = U.$('#nt-lcd'), th = T.Lab.thermo;
      if (!w || !th || !th.lcd) return;
      w.hidden = !on;
      const cv = U.$('canvas', w), x = cv.getContext('2d');
      const copy = () => { if (w.hidden || !th.lcd.image) return; x.clearRect(0, 0, cv.width, cv.height); x.drawImage(th.lcd.image, 0, 0, cv.width, cv.height); };
      th.onLcd = on ? copy : null;
      if (on) copy();
    },
    tempError(msg) {
      const e = U.$('#nt-err'), i = U.$('#nt-val');
      e.hidden = !msg; e.textContent = msg;
      i.setAttribute('aria-invalid', msg ? 'true' : 'false');
      U.$('#nt-card').classList.toggle('bad', !!msg);
    },
    /** Defteri aç ve sıcaklık kartını göster */
    askTemp(quiet) {
      if (T.Mobile && T.Mobile.openPane) T.Mobile.openPane('nb', true);
      const c = U.$('#nt-card');
      c.classList.remove('pop'); void c.offsetWidth; c.classList.add('pop');
      if (!quiet) U.toast(this.needTemp() === 'last' ? '🌡 Önce son sıcaklığı termometreden oku ve kaydet.' : '🌡 Önce ilk sıcaklığı termometreden oku ve kaydet.');
      if (!matchMedia('(pointer: coarse)').matches) U.$('#nt-val').focus({ preventScroll: true });
    },
    saveTemp() {
      const need = this.needTemp(), i = U.$('#nt-val'), raw = i.value.trim();
      if (!need) return;
      const bad = (m) => { this.tempError(m); T.Audio.error(); if (matchMedia('(pointer: coarse)').matches) i.blur(); /* klavye kapansın, termometre görünsün */ else { i.focus({ preventScroll: true }); i.select(); } U.revealRange(U.$('#nt-card'), U.$('#nt-err')); };
      if (!/^-?\d+(,\d+)?$/.test(raw)) { bad('Göstergedeki sayıyı yaz. Örnek yazım: 18,5'); return; }
      const v = parseFloat(raw.replace(',', '.')), real = Math.round(T.Lab.thermo.temp * 10) / 10;
      if (Math.abs(v - real) > 0.1 + 1e-6) { bad('Göstergeye yeniden bak: yazdığın değer termometreden 0,1 °C’den fazla farklı.'); return; }
      S.data[need === 'first' ? 'tFirst' : 'tLast'] = /,/.test(raw) ? raw : raw + ',0';
      S.save();
      T.Audio.success();
      i.blur();
      if (T.Lab.thermoZoom) T.Lab.toggleThermo(false); // kaydedince kaplara geri dönülür
      this.refresh();
      if (need === 'first') { if (T.Mobile && T.Mobile.openPane) T.Mobile.openPane('nb', false); }
      else {
        this.graph('draw');
        if (!matchMedia('(pointer: coarse)').matches) U.$('#obs-text').focus({ preventScroll: true });
      }
    },
    /** Sonuç cümlesi: termometrenin gösterdiği model değerleri (öğrenci 0,1 °C farklı okusa da koşullarla çelişmez) */
    tempResult() {
      const f = (v) => '<b>' + v.toFixed(1).replace('.', ',') + '\u00a0°C</b>';
      return `Bu sanal deneyde başlangıç sıcaklığı ${f(22)}, son sıcaklık ${f(S.reaction.obs.temp || 22)}’dir. Değerler seçilen model koşullarına aittir.`;
    },
    /** Model koşulları. Derişim tanımlı değildir: sıcaklıklar tepkimeye özel model değerleridir. */
    modelRules() {
      const r = S.reaction, solid = !r.fixed.vol;
      const rules = [
        `${r.fixed.name}: ${solid ? 'katı' : r.fixed.vol + ' mL'}, 22,0\u00a0°C`,
        `${r.added.name}: ${r.added.vol} mL, 22,0\u00a0°C`,
        'Küçük beherdeki çözeltinin tamamı büyük behere aktarılır.',
        `Derişim: ${/^Derişik/.test(r.conc || '') ? 'derişik' : 'seyreltik'} kabul edilir; sayısal değer tanımlı değildir.`,
        'Sıcaklıklar model değeridir; derişimden hesaplanmaz.',
        'Ortamla ısı alışverişi hesaba katılmaz.',
        `Saat ${T.Lab.TIME_SCALE} kat hızlı: 1 saniye, modelde ${T.Lab.TIME_SCALE} saniyedir.`,
        'Bu grafikten doğrudan tepkime entalpisi hesaplanamaz.'
      ];
      // asit–karbonat deneyleri: sonuç bütün gruba genellenmesin
      if (['nahco3_hcl', 'caco3_hcl', 'na2co3_hcl'].includes(r.id)) rules.push('Bu sonuç yalnız bu deneye aittir; tüm asit–karbonat tepkimelerine genellenemez.');
      return rules;
    },
    /** Özet ve rapor için sıcaklık kaydı (yazılmadıysa boş) */
    tempNote() {
      const d = S.data, f = (v) => T.escapeHtml(v) + ' °C';
      const rec = [d.tFirst && 'İlk sıcaklık: ' + f(d.tFirst), d.tLast && 'Son sıcaklık: ' + f(d.tLast)].filter(Boolean).join(' · ');
      if (d.tFirst && d.tLast && S.reaction) return rec + '<br>' + this.tempResult() + '<br><small>Model koşulları: ' + this.modelRules().map((x) => x.replace(/\.$/, '')).join(' · ') + '</small>';
      return rec;
    },
    /** Not alanı çözelti aktarılınca açılır; yazılmış not deney yenilense de açık kalır */
    canNote() {
      return this.canCheck() || ['pouring', 'reacting', 'done'].includes(T.Lab.state) || !!(S.reaction && (S.data.observation || '').trim());
    },
    canCheck() {
      // denetim, son sıcaklık kaydedilince açılır (not daha önce de alınabilir)
      return (T.Lab.state === 'done' && !!S.data.tLast) || S.data.done[1];
    },
    refresh() {
      if (!this.built) return;
      const d = S.data, st = T.Lab.state;
      U.$$('#reaction-list li').forEach((li) => {
        li.classList.toggle('on', li.dataset.id === d.reaction);
        li.classList.toggle('done-mark', !!d.completedReactions[li.dataset.id]);
      });
      const r = S.reaction;
      U.$('#nb-reaction').textContent = r ? r.name : '';
      this.syncPanel();
      const chk = (id, done, now) => { const el = U.$('#' + id); el.classList.toggle('done', done); el.classList.toggle('now', !done && now); };
      const poured = ['reacting', 'done'].includes(st) || st === 'pouring';
      chk('chk-select', !!r, !r);
      chk('chk-first', !!d.tFirst || !!d.done[1], !!r && st === 'ready');
      chk('chk-pour', ['reacting', 'done'].includes(st) || !!d.done[1], !!r && st === 'ready' && !!d.tFirst);
      chk('chk-watch', st === 'done' || !!d.done[1], poured);
      chk('chk-write', !!d.done[1], st === 'done' || st === 'reacting');
      U.$('#btn-pour').disabled = st !== 'ready';
      U.$('#btn-reset-exp').disabled = !r || st === 'ready' || st === 'pouring';
      const ta = U.$('#obs-text');
      ta.disabled = !this.canNote();
      // çözelti aktarılana kadar gözlem bölümü tek satırlık not olarak bekler (geniş ekran); sonra geçici not alınabilir
      U.$('#notebook').classList.toggle('obs-locked', ta.disabled && !d.done[1]);
      const noting = !ta.disabled && !this.canCheck();
      U.$('#notebook').classList.toggle('obs-note', noting);
      U.$('#obs-lock').textContent = noting && ['idle', 'ready'].includes(st) ? '📝 Notun duruyor. Kontrol için deneyi yeniden yap.' : noting ? '📝 Şimdiden not alabilirsin. Kontrol, son sıcaklık kaydedilince açılır.' : '🔒 Not alanı, çözelti aktarılınca açılır.';
      this.syncTemps();
      ta.placeholder = ta.disabled ? 'Çözeltiyi aktarınca gördüklerini buraya yazabilirsin…' : 'Örnek başlangıç: “Maddeler karıştırıldığında…”';
      this.flow();
      this.setMainButton();
    },
    /** gözlem ölçütleri: '' bekliyor · o tamam · w eksik · x yanlış · t öğretmen değerlendirecek */
    criteria(see, temp) {
      const set = (k, st) => {
        const el = U.$('#obs-crit [data-c=' + k + ']');
        el.className = st ? 'c-' + st : '';
        U.$('i', el).textContent = { o: '✓', x: '!', t: '…', r: '•' }[st] || '○';
        U.$('.sr-only', el).textContent = { o: ': tamam', w: ': eksik', x: ': yeniden bak', t: ': öğretmen değerlendirecek', r: ': anlaşıldı, henüz denetlenmedi' }[st] || '';
        el.title = st === 'r' ? 'Yazdığın anlaşıldı. Doğru olup olmadığını Gözlemi kontrol et söyler.' : '';
      };
      if (see != null) { set('see', see); set('temp', temp); }
      set('num', S.data.tFirst && S.data.tLast ? 'o' : '');
    },
    /** yazarken tanıma: yalnızca anlaşıldı mı; denetlenen metin değişmediyse denetimin sonucu kalır */
    live() {
      const ta = U.$('#obs-text'), r = S.reaction;
      if (!r || this.passed || U.normTR(ta.value) === this.checkedText) return;
      const k = T.Eval.recognize(ta.value, r);
      this.criteria(k.see ? 'r' : '', k.temp ? 'r' : '');
    },
    teacherNote() {
      U.feedback(U.$('#obs-feedback'), 'info', 'Öğretmenin değerlendirecek', 'Gözlemin yazdığın gibi kaydedildi. Sonundaki öğrenci raporunda “öğretmen değerlendirmesi bekliyor” yazar.');
    },
    /** sistem cümleyi tanıyamadı: öğrenci gözlemini öğretmenine bırakıp ilerler */
    toTeacher() {
      S.data.observation = U.$('#obs-text').value;
      S.data.obsTeacher = true;
      this.passed = true;
      S.complete(1);
      this.criteria('t', 't');
      this.teacherNote();
      T.App.renderStepper();
      this.setMainButton();
      U.$('#btn-check-obs').focus({ preventScroll: true });
      this.revealFeedback();
    },
    setMainButton() {
      this.criteria();
      if (this.passed) this.flow(); // geçince şerit halkası ✓ Tamamlandı
      const b = U.$('#btn-check-obs');
      if (this.passed) {
        b.textContent = 'Tanecik düzeyine geç\u00a0→';
        b.className = 'btn success block pulse';
        b.disabled = false;
      } else {
        b.innerHTML = '<span class="ob-l">Gözlemi kontrol et</span><span class="ob-s">Kontrol et</span>';
        b.className = 'btn primary block';
        b.disabled = !this.canCheck() || U.wordCount(U.$('#obs-text').value) < 1;
      }
    },
    onMainButton() {
      if (this.passed) { T.App.go(2); return; }
      if (!S.data.done[1] && !S.data.tLast) {
        if (this.needTemp() === 'last') this.askTemp();
        else U.toast('🌡 Tepkime bitsin, sonra son sıcaklığı termometreden oku ve kaydet.');
        return;
      }
      const r = S.reaction;
      const text = U.$('#obs-text').value;
      // aynı metin yeniden gönderilirse yeni deneme sayılmaz
      const same = this.tries && U.normTR(text) === this.lastText;
      if (!same) { this.tries = (this.tries || 0) + 1; this.lastText = U.normTR(text); }
      S.data.obsTries = this.tries;
      const res = T.Eval.evaluateObservation(text, r, this.tries);
      if (!same) {
        if (res.unsure) this.unsure = (this.unsure || 0) + 1;
        if (res.see === 'w') this.misses = (this.misses || 0) + 1;
      }
      // ikinci kez anlaşılmazsa (ya da kaptaki gözlem üçüncü denemede de tanınmadıysa) öğretmen seçeneği
      const ask = (res.unsure && this.unsure >= 2) || (res.kind === 'warn' && res.see === 'w' && this.misses >= 3);
      U.feedback(U.$('#obs-feedback'), res.kind, res.title, res.text + (ask ? ' Doğru yazdığını düşünüyorsan öğretmenine bırakabilirsin.<div class="obs-ask"><button type="button" class="btn sm" data-a="again">Yeniden yaz</button><button type="button" class="btn sm" data-a="teacher">Öğretmenim değerlendirsin</button></div>' : ''));
      if (ask) {
        U.$('#obs-feedback [data-a=again]').addEventListener('click', () => { const t = U.$('#obs-text'); t.focus(); t.select(); });
        U.$('#obs-feedback [data-a=teacher]').addEventListener('click', () => this.toTeacher());
      }
      this.criteria(res.see, res.temp);
      this.checkedText = U.normTR(text);
      if (res.kind === 'ok') {
        this.passed = true;
        S.data.observation = text;
        S.data.obsTeacher = false;
        S.complete(1);
        T.Audio.success();
        T.App.renderStepper();
      } else T.Audio.error();
      this.setMainButton();
      this.revealFeedback();
    },
    revealFeedback() {
      // dönüt ve altındaki düğme ekranın dışında kaldıysa görünür olacak kadar kaydır
      const fb = U.$('#obs-feedback'), btn = U.$('#btn-check-obs');
      requestAnimationFrame(() => {
        U.revealRange(fb, btn.offsetParent ? btn : fb);
        // dikey telefonda düğme defterin altına sabit: dönüt onun arkasında kalmasın, defter sona kaysın
        const nb = U.$('#notebook');
        if (document.documentElement.classList.contains('phone-p') && nb && nb.scrollHeight > nb.clientHeight + 1) nb.scrollTop = nb.scrollHeight;
      });
    }
  };
  T.Stage1 = Stage1;
})(window.TUY);
