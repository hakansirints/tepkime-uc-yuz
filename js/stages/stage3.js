/* AŞAMA 3 — Atom takibi: işaretlenen atom tepkime sonrasında hangi taneciktedir?
   Düzen (öğretmenin tasarımı, A2): solda görev kartı · Önce → Sonra.
   Canlandırma ayrı bir kartta değil, Önce kartında oynar; bitince kart başlangıç hâline döner. */
(function (T) {
  'use strict';
  const U = T.U, h = U.h, S = T.State, Mol = T.Mol, V = () => T.Viewer;

  function expand(ms) { const o = []; Object.keys(ms).forEach((s) => { for (let i = 0; i < ms[s]; i++) o.push(s); }); return o; }
  const LAY = { gap: 0.9, aspect: 1.6 }; // canlandırmanın (Rearranger) yerleşimiyle aynı: geçişte tanecikler yerinden oynamaz

  const ANIM_NOTE = 'Bu canlandırma, atomların korunmasını açıklayan olası bir modeldir; tepkimenin gerçek basamaklarını birebir göstermez.';
  // Atom takibi sınanmamış modelle yapılır: uyarı bütün adımlarda görünür, model doğrulanınca kalkar
  const DRAFT = 'Bu senin henüz bilimsel ölçütlerle sınanmamış taslak modelin.';
  const draftNote = (cls) => {
    const st = S.modelState();
    return st === 'ok' ? null : h('p.trk-draft.' + cls, { html: '<span aria-hidden="true">📝</span> ' + (st === 'bad' ? 'Bu modelin son sınamada bilimsel ölçütleri geçmedi.' : DRAFT) });
  };
  /* İyon görevi: tek atomlu iyonlarda (ve bütün hâlde kalan nitratta) "Na⁺ içindeki sodyum" denmez, iyonun kendisi izlenir.
     Taslakta bu iyon yoksa (ör. HCl molekülü çizilmişse) boş döner; görev atom diliyle sürer. */
  function ionOf(t, ids) {
    const s = T.SPECIES[t.from], one = s.atoms.length === 1;
    if (s.kind !== 'ion' || !(one || t.spectator) || !ids.includes(t.from)) return null;
    const nm = s.name.charAt(0).toLocaleLowerCase('tr-TR') + s.name.slice(1);
    return { f: s.f, one, nm, nun: `${nm}nun (${s.f})`, na: `${nm}na (${s.f})` };
  }
  const ASK4 = 'Gerçek tepkimede de böyle mi? Bunu 4. aşamada sınayacaksın.';
  const Stage3 = {
    enter(body) {
      const r = S.reaction;
      this.r = r;
      this.model = S.data.model;
      this.tasks = r.track;
      // yarıda bırakılan aşama kaldığı görevden sürer (model değiştiyse baştan)
      const d = S.data, lg = !d.done[3] && d.trackSig === S.modelSig() && Array.isArray(d.trackLog) && d.trackLog.length < r.track.length ? d.trackLog : [];
      this.ti = lg.length;
      this.results = lg.slice();
      const mk = (title, sub, n, reg) => h('div.mpanel.aq', null,
        h('div.ptitle', null, h('span.n.r-' + reg, { text: n }), h('span.ptxt', { text: title }), h('span.psub', { text: sub })), h('div.pempty'));
      this.pBefore = mk('Tepkime öncesi', '· karıştırmadan önce', '1', 'before');
      this.pAfter = mk('Tepkime sonrası', '· tepkime bitince', '2', 'after');
      this.playBtn = h('button.btn.sm.primary', { text: '▶ Oynat' });
      this.backBtn = h('button.btn.sm.ghost', { text: '↺ Başa dön', title: 'Kartı tepkime öncesi hâline döndür' });
      this.backBtn.hidden = true;
      this.backBtn.addEventListener('click', () => { if (this.rearr && this.rearr.t > 0) { this.rearr.pause(); this.rewinding = true; } });
      this.slider = h('input', { type: 'range', min: 0, max: 1000, value: 0, style: { width: '140px' }, 'aria-label': 'Zaman' });
      this.pbtns = h('div.pbtns', null, this.slider, this.backBtn, this.playBtn);
      this.pbtns.hidden = true; // atom işaretlenince görünür
      this.pBefore.appendChild(this.pbtns);
      this.capB = h('div.pnote.trk-cap');
      this.capA = h('div.pnote.trk-cap');
      this.pBefore.appendChild(this.capB);
      this.pAfter.appendChild(this.capA);
      // tek yönerge: dokunulacak kartın başlığında (kadraj başlıkla birlikte ona yer açar)
      this.callB = h('div.trk-call'); this.callA = h('div.trk-call');
      this.pBefore.querySelector('.ptitle').appendChild(this.callB);
      // telefonda canlandırma notu yer kaplamasın: Önce kartının başlığında ⓘ, dokununca açılır
      this.pBefore.querySelector('.ptitle').appendChild(this._noteBtn());
      this.pAfter.querySelector('.ptitle').appendChild(this.callA);
      // Önce → Sonra oku: canlandırma sırasında sarı, görev bitince yeşil
      this.arrow = U.trkArrow();
      this.side = h('div.side-card.trk-side');
      // uyarının yeri: geniş ekranda görev kartı, dikey telefonda kartların üstü, yatay telefonda alt şerit (CSS biri dışında gizler)
      const dp = draftNote('d-p'), dl = draftNote('d-l');
      if (dp) body.appendChild(dp);
      body.appendChild(h('div.grid-track.track-a', null, h('div.track-main', null, this.pBefore, this.arrow, this.pAfter), this.side));
      this.footer = h('div.ws-footer', null, dl, h('span.grow', { html: 'Atomların izini sürerek <b>atomların yok olmadığını, yeniden düzenlendiğini</b> göreceksin.' }));
      body.appendChild(this.footer);

      V().buyut(this.pBefore, { dikey: false }); V().buyut(this.pAfter, { dikey: false });
      this.vb = V().addPanel(this.pBefore, { fitPad: 1.2, onPick: (hit) => this.pickBefore(hit) });
      this.va = V().addPanel(this.pAfter, { fitPad: 1.2, onPick: (hit) => this.pickAfter(hit) });
      this.vb.onUpdate((dt) => { this._tick(dt); this._keyPlace('b'); });
      this._tt = 0; this._warnA = this._warnB = null;
      this._rm = matchMedia('(prefers-reduced-motion: reduce)').matches;
      this.va.onUpdate((dt) => { this._tt += dt; this._wave(); this._keyPlace('a'); });
      this.playBtn.addEventListener('click', () => this.play());
      this.slider.addEventListener('input', () => {
        if (!this.rearr) return;
        this.rewinding = false;
        this.rearr.pause();
        const t = this.slider.value / 1000;
        this.showAnim(t > 0);
        this.rearr.seek(t);
        if (t >= 1 && this.step === 2) this.onPlayed();
        this.paintCaps();
        this._phase();
      });
      this.buildStatic();
      this.startTask();
    },
    buildStatic() {
      // dikey telefonda kart uzun: tanecikler daha az sütuna dizilir
      LAY.aspect = document.documentElement.classList.contains('phone-p') && window.innerHeight > 700 ? 1.2 : 1.6;
      this.bIds = expand(this.model.before);
      this.aIds = expand(this.model.after);
      const add = (panel, ids) => {
        const gs = ids.map((sid, i) => { const g = Mol.build(sid, { labelH: 0.55 }); g.userData.pickable = true; g.userData.index = i; return g; });
        const pos = Mol.layout(gs, LAY);
        gs.forEach((g, i) => { g.position.copy(pos[i]); panel.root.add(g); });
        return gs;
      };
      this.bGroups = add(this.vb, this.bIds);
      this.aGroups = add(this.va, this.aIds);
      this.va.fit(true);
      this._kb = false;
      this.keyB = this._keys(this.pBefore, this.bGroups, (g) => this.pickBefore({ group: g }));
      this.keyA = this._keys(this.pAfter, this.aGroups, (g) => this.pickAfter({ group: g }));
      // canlandırma Önce kartında: kadraj baştan hem önce hem sonra konumlarını kapsar (oynarken kamera zıplamaz)
      this.rearr = new T.Rearranger(this.vb, this.model.before, this.model.after, { duration: 6.5, aspect: LAY.aspect });
      this.rearr.group.visible = false;
      this.vb.fit(true, this.rearr.fitBoth());
    },
    /** Klavye ve ekran okuyucu: her taneciğin yerinde, yalnız Tab ile gelince görünen bir düğme (fare ve dokunmatiği etkilemez) */
    _keys(panel, groups, pick) {
      const box = h('div.trk-kb', { role: 'group', 'aria-label': 'Tanecikler', hidden: true });
      groups.forEach((g) => {
        const sid = g.userData.sid, b = h('button', { type: 'button', 'aria-label': T.SPECIES[sid].name + ', ' + T.speciesLabel(sid) + ': seç' });
        b.addEventListener('click', () => { const s = this.step; this._kb = true; pick(g); if (this.step !== s) this._keyNext(); });
        box.appendChild(b);
      });
      panel.appendChild(box);
      return box;
    },
    /** Seçimden sonra odak kaybolmasın: sıradaki düğmeye geçer */
    _keyNext() {
      requestAnimationFrame(() => requestAnimationFrame(() => {
        const seen = (x) => x && x.offsetParent;
        const el = this.step === 1 ? this.keyB.firstChild : this.step === 2 ? this.playBtn : [...document.querySelectorAll('#ws-task .btn, .trk-side .trk-acts .btn')].find(seen);
        if (seen(el)) el.focus({ preventScroll: true });
      }));
    },
    _keyPlace(side) {
      const box = side === 'b' ? this.keyB : this.keyA; if (!box) return;
      const on = this.step === (side === 'b' ? 1 : 3);
      if (box.hidden === on) box.hidden = !on;
      if (!on || !box.contains(document.activeElement)) return;
      const p = side === 'b' ? this.vb : this.va, W = p.el.clientWidth, H = p.el.clientHeight;
      (side === 'b' ? this.bGroups : this.aGroups).forEach((g, i) => {
        const e = box.children[i], R = g.userData.radius + 0.32;
        if (e !== document.activeElement) return;
        g.getWorldPosition(_kp); _kp.y -= 0.22; _kq.set(0, R, 0).applyQuaternion(p.camera.quaternion).add(_kp);
        _kp.project(p.camera); _kq.project(p.camera);
        const r = Math.max(16, Math.abs(_kq.y - _kp.y) * H / 2), x = (_kp.x + 1) * W / 2, y = (1 - _kp.y) * H / 2;
        e.style.cssText = `left:${x - r}px;top:${y - r}px;width:${2 * r}px;height:${2 * r}px`;
      });
    },
    /** Önce kartında durağan tanecikler ↔ canlandırma */
    showAnim(on) {
      this.rearr.group.visible = on;
      this.bGroups.forEach((g) => { g.visible = !on; });
    },
    /** Önce kartının başlığı canlandırmanın evresini söyler:
        Önce (başta) → Tanecikler etkileşirken (oynarken / kaydırıcı ortada) → Etkileşim tamamlandı (sonda) */
    _phase() {
      const R = this.rearr;
      const ph = !R || !R.group.visible || R.t <= 0 ? 'before' : (R.t >= 0.98 && !R.playing && !this.rewinding ? 'done' : 'mid');
      if (ph === this._ph) return;
      this._ph = ph;
      const P = this.pBefore;
      P.classList.toggle('ph-mid', ph === 'mid');
      P.classList.toggle('ph-done', ph === 'done');
      P.querySelector('.ptxt').textContent = ph === 'before' ? 'Tepkime öncesi' : ph === 'mid' ? 'Tanecikler etkileşirken' : 'Etkileşim tamamlandı';
      P.querySelector('.psub').textContent = ph === 'before' ? '· karıştırmadan önce' : '';
      P.querySelector('.ptitle .n').textContent = ph === 'before' ? '1' : ph === 'mid' ? '⟳' : '✓';
      this.backBtn.hidden = ph === 'before';
    },
    /** Kart duruma göre ok çipi (canlandırma dururken) */
    _restArrow() {
      if (this.step === 2) this.arrow.set('ready', '▶ hazır');
      else if (this.step === 3) this.arrow.set('ready', 'izlendi');
      else if (this.step >= 4) this.arrow.set('ok', this.ion ? '✓ aynı iyon' : '✓ aynı atom');
    },
    _tick(dt) {
      const R = this.rearr;
      if (!R) return;
      if (this.rewinding) {
        // "↺ Başa dön": kart kısa bir geri sarmayla tepkime öncesi hâline döner
        R.seek(Math.max(0, R.t - dt * 1.6));
        this.slider.value = Math.round(R.t * 1000);
        if (R.t <= 0) {
          this.rewinding = false;
          this.showAnim(false);
          this._restArrow();
          this.paintCaps();
        }
        this._phase();
        return;
      }
      R.update(dt);
      if (R.playing) this.slider.value = Math.round(R.t * 1000);
      this._phase();
    },
    startTask() {
      const t = this.tasks[this.ti];
      this.ion = ionOf(t, this.bIds);
      this.step = 1;
      this.chosenB = null;
      this.mapInfo = null;
      this._warnA = this._warnB = null;
      this.rewinding = false;
      if (this.rearr) { this.rearr.pause(); this.rearr.untrack(); this.rearr.seek(0); this.showAnim(false); this.slider.value = 0; }
      this._phase();
      this.pbtns.hidden = true;
      this.playBtn.textContent = '▶ Oynat';
      this.arrow.set('wait', this.ion ? 'iyonu seç' : 'atomu seç');
      this.pAfter.classList.remove('trk-done');
      this.clearMarks();
      this.renderSide();
      // modelde bu atom var mı?
      const has = this.bIds.some((sid) => T.SPECIES[sid].atoms.some((a) => a.el === t.el));
      if (!has) {
        this.fb('bad', 'Modelinde bu atom yok', `Tepkime öncesi modelinde <b>${t.name}</b> atomu içeren bir tanecik bulunmuyor. Kaplardaki maddeleri düşün ve modelini düzelt.`,
          [{ text: '← Modeline dön (Aşama 2)', cls: '.primary', onclick: () => T.App.go(2) }]);
      }
    },
    _clearSide() { this.side.innerHTML = ''; const n = draftNote('d-s'); if (n) this.side.appendChild(n); },
    /* Görev kartı (solda): küçük başlık + büyük görev cümlesi + 3 adım + dönüt + renk anahtarı.
       Telefonda aynı kart "Görev" sekmesidir. */
    renderSide() {
      const t = this.tasks[this.ti], I = this.ion;
      const steps = I ? [
        `Başlangıçtaki <b>${I.na}</b> dokun.`,
        'İşaretlenen iyonu takip et: <b>▶ Oynat</b> ile izle.',
        'Son durumda işaretli iyonun nerede olduğunu bul.'
      ] : [
        `Başlangıçta <b>${t.name}</b> atomu içeren taneciğe dokun.`,
        'İşaretlenen atomu takip et: <b>▶ Oynat</b> ile izle.',
        'Son durumda aynı atomun hangi tanecikte olduğunu seç.'
      ];
      this._clearSide();
      // başlık sarmalayıcısı masaüstünde görünmez (display: contents); yatay telefonda görev cümlesi ile "Görev 1/2" tek satırda
      this.side.appendChild(h('div.trk-hd', null,
        h('h3', { text: `🎯 Görev ${this.ti + 1}/${this.tasks.length}` }),
        // renk noktası son kelimeyle aynı satırda kalsın
        h('div.trk-title', null, `${cap(I ? I.nun : t.name + ' atomunun')} izini `,
          h('span.nw', null, 'sür.', h('span.wt-dot', { style: { background: U.hex(T.ELEMENTS[t.el].color) } })))));
      if (I) this.side.appendChild(h('p.small.muted', { style: { margin: '-4px 0 2px' }, text: (I.one ? '' : `Sarı halka iyonun ${t.name} atomunu gösterir. `) + (t.spectator ? 'Tepkime öncesinde ve sonrasında aynı iyon mu? İzle ve karar ver.' : 'Tepkime bitince bu iyon nerede? İzle ve bul.') }));
      // Tek adım (B modeli): 3 parçalı ilerleme + yalnızca o anki adım büyük + hangi kartta + "Sıradaki"
      const cur = this.step - 1; // 0..2; 3 = bitti
      const bar = h('div.trk-bar', { role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': '3', 'aria-valuenow': String(Math.min(cur, 3)) });
      [0, 1, 2].forEach((i) => bar.appendChild(h('i' + (i < cur ? '.d' : i === cur ? '.c' : ''))));
      this.side.appendChild(bar);
      // canlandırma notu: izlemeden önce görünür, ▶ Oynat'a basınca kalkar
      if (cur <= 1) { this.noteEl = h('p.trk-note', { html: '<span aria-hidden="true">ⓘ</span> ' + ANIM_NOTE }); this.side.appendChild(this.noteEl); }
      if (cur <= 2) {
        const reg = cur === 2
          ? '<span class="sn r-after">2</span>Tepkime sonrası kartında'
          : '<span class="sn r-before">1</span>Tepkime öncesi kartında';
        this.side.appendChild(h('div.trk-now', null,
          h('div.trk-stp', { text: `Adım ${cur + 1}/3` }),
          h('div.trk-big', { html: steps[cur] }),
          h('span.trk-reg', { html: reg })));
        this.side.appendChild(h('div.trk-next', { html: cur < 2
          ? 'Sıradaki: <b>' + steps[cur + 1].replace(/<[^>]+>/g, '') + '</b>' : 'Son adım.' }));
      }
      this.fbEl = h('div');
      this.side.appendChild(this.fbEl);
      const leg = h('div.legend.trk-keys');
      const els = new Set(); this.bIds.concat(this.aIds).forEach((sid) => T.SPECIES[sid].atoms.forEach((a) => els.add(a.el)));
      // telefonda alttaki kutu: cümle yerine kısa adım şeridi (yönerge kartın içinde)
      if (cur <= 2) {
        const L = ['Dokun', 'İzle', 'Bul'], sw = h('div.trk-steps');
        L.forEach((x, i) => { if (i) sw.appendChild(h('em', { text: '→' })); sw.appendChild(h('span' + (i < cur ? '.ok' : i === cur ? '.on' : ''), null, h('i', { text: i < cur ? '✓' : String(i + 1) }), x)); });
        this.side.appendChild(sw);
      }
      T.EL_ORDER.filter((e) => els.has(e)).forEach((e) => leg.appendChild(h('span' + (e === t.el && cur <= 2 ? '.hl' : ''), null,h('i', { style: { background: U.hex(T.ELEMENTS[e].color) } }), h('b', { text: e }), ' ' + T.ELEMENTS[e].name)));
      leg.appendChild(h('span.tk', null, h('i'), I && I.one ? 'Takip edilen iyon' : 'Takip edilen atom'));
      this.side.appendChild(leg);
      this.fbState = null;
      this.paintCaps();
      this.strip();
    },
    /** Dokunma zemini: tanecik düğme gibi görünür (kameraya dönük açık disk + ince kenar + sırayla yayılan halka).
        Disk dokunulabilir: taneciğin çevresine dokunmak da onu seçer. */
    _plates(groups, on) {
      (groups || []).forEach((g, i) => {
        let p = g.userData.tapPl;
        if (on && !p) {
          const R = g.userData.radius + 0.32, face = function () {
            this.parent.getWorldQuaternion(_q3); this.quaternion.copy(_q3.invert().multiply(_cam3)); this.updateMatrixWorld(true);
          };
          const mat = (o) => new THREE.MeshBasicMaterial(Object.assign({ color: 0x0a84ff, transparent: true, depthWrite: false }, o));
          const disc = new THREE.Mesh(new THREE.CircleGeometry(R, 48), mat({ opacity: 0.09 }));
          const edge = new THREE.Mesh(new THREE.TorusGeometry(R, 0.022, 6, 72), mat({ opacity: 0.5 }));
          const wave = new THREE.Mesh(new THREE.TorusGeometry(R, 0.045, 6, 72), mat({ opacity: 0, depthTest: false }));
          disc.userData.noFit = true;
          [edge, wave].forEach((m) => { m.userData.ghost = true; m.userData.noPick = true; m.userData.noFit = true; });
          wave.renderOrder = 30;
          p = new THREE.Group(); p.add(disc, edge, wave);
          p.position.y = -0.22;
          [disc, edge, wave].forEach((m) => { m.onBeforeRender = function (r, s, c) { _cam3.copy(c.quaternion); face.call(this); }; });
          p.userData.wave = wave; p.userData.ph = i * 0.45;
          g.add(p); g.userData.tapPl = p;
        }
        if (p) p.visible = !!on;
      });
    },
    _wave() {
      const k = (gs) => (gs || []).forEach((g) => {
        const p = g.userData.tapPl; if (!p || !p.visible) return;
        const t = ((this._tt - p.userData.ph) % 2.4 + 2.4) % 2.4 / 2.4, w = p.userData.wave;
        const s = t < 0.6 ? t / 0.6 : 1;
        w.scale.setScalar(0.97 + s * 0.16); w.material.opacity = t < 0.6 ? 0.75 * (1 - s) : 0;
      });
      if (this._rm) return;
      k(this.bGroups); k(this.aGroups);
    },
    _warn(side, html) {
      const o = { html, until: Date.now() + 3200 };
      if (side === 'b') this._warnB = o; else this._warnA = o;
      this.paintCaps();
      clearTimeout(this._warnTmr);
      this._warnTmr = setTimeout(() => this.paintCaps(), 3300);
    },
    /** Kartların altındaki kısa yönlendirme yazıları */
    paintCaps() {
      const t = this.tasks[this.ti];
      const R = this.rearr;
      let b = '', a = '';
      if (this.step === 1) { b = `İzlenecek atomu içeren taneciğe <b>dokun</b>.`; a = 'Tepkime bitince kapta bulunan tanecikler.'; }
      else if (this.step === 2) {
        b = R && (R.playing || R.t > 0) ? 'Sarı halkalı atomu gözünle takip et…' : `${cap(t.name)} atomu işaretlendi. <b>▶ Oynat</b>'a bas.`;
        a = 'Tepkime bitince kapta bulunan tanecikler.';
        if (this._played && R && R.t >= 0.98) b = '<span class="ev">✓ Atomlar yeniden düzenlendi. Şimdi <b>Tepkime sonrası</b> kartına bak.</span>';
      } else if (this.step === 3) {
        const moving = R && (R.playing || R.t > 0);
        b = !moving ? 'Tekrar izlemek için <b>▶ Tekrar izle</b>.'
          : R.t >= 0.98 && !R.playing && !this.rewinding ? '<span class="ev">✓ Atomlar yeniden düzenlendi. Sarı halkalı atom nerede?</span>' : 'Sarı halkalı atomu gözünle takip et…';
        a = `Aynı ${t.name} atomu şimdi hangi tanecikte? <b>Dokun.</b>`;
      } else { b = ''; a = this._doneCap || ''; }
      // tek yönerge kartın başlığında; alttaki yazı yalnızca canlandırma sırasında kalır
      const I = this.ion, dot = `<i style="background:${U.hex(T.ELEMENTS[t.el].color)}"></i>`;
      const chip = `<span class="trk-chip">${dot}${I ? I.f + ' ' + I.nm : t.el + ' ' + t.name}</span>`;
      const follow = I ? 'Sarı halkayı gözünle takip et…' : 'Sarı halkalı atomu gözünle takip et…';
      const moving = R && (R.playing || (R.t > 0 && R.t < 0.98) || this.rewinding);
      let cb = ['', ''], ca = ['', ''];
      if (this.step === 1) { cb = ['', `👆 Dokun: ${chip}${I ? '' : ' içeren tanecik'}`]; ca = ['lock', '🔒 3. adımda burada seçeceksin']; b = ''; a = ''; }
      else if (this.step === 2) {
        cb = moving ? ['', follow] : ['', `▶ <b>Oynat</b>'a bas, sarı halka${I ? 'yı' : 'lı atomu'} izle`];
        ca = ['lock', '🔒 İzledikten sonra burada seçeceksin']; b = ''; a = '';
      } else if (this.step === 3) {
        cb = moving ? ['', follow] : ['good', '✓ İzledin. Sıra <b>Tepkime sonrası</b> kartında ↓'];
        ca = ['', `👆 Dokun: sarı halkalı <span class="trk-chip">${dot}${I ? I.f : t.el}</span> ${I ? 'şimdi nerede' : 'hangi tanecikte'}?`]; b = ''; a = '';
      } else if (this.step >= 4 && this._doneCap) { ca = ['good', this._doneCap]; a = ''; }
      const now = Date.now();
      if (this._warnB && this._warnB.until > now && this.step === 1) cb = ['warn', this._warnB.html];
      if (this._warnA && this._warnA.until > now && this.step === 3) ca = ['warn', this._warnA.html];
      const setCall = (el, v, vw) => {
        const cls = 'trk-call' + (v[0] ? ' ' + v[0] : '');
        if (el.className === cls && el.innerHTML === v[1]) return;
        el.className = cls; el.innerHTML = v[1];
        if (vw) requestAnimationFrame(() => vw.fit(false, vw === this.vb && this.rearr ? this.rearr.fitBoth() : undefined));
      };
      setCall(this.callB, cb, this.vb); setCall(this.callA, ca, this.va);
      this.pAfter.classList.toggle('trk-lock', this.step < 3);
      this._plates(this.bGroups, this.step === 1);
      this._plates(this.aGroups, this.step === 3);
      (this.aGroups || []).forEach((g) => Mol.setDim(g, this.step < 3));
      this.capB.innerHTML = b;
      // Sonra kartının yazısı değişince kadraj yazıya yer açsın (dar ekranda tanecikle çakışmasın)
      if (this.capA.innerHTML !== a) { this.capA.innerHTML = a; if (this.va) requestAnimationFrame(() => this.va && this.va.fit(false)); }
    },
    /* Görev şeridi: masaüstünde görev başlığı + ilerleme (adımlar soldaki kartta).
       Telefonda şerit üst barda tek satırdır: orada metin o anki eylemi söyler. */
    strip() {
      const t = this.tasks[this.ti], I = this.ion;
      const st = [this.ti + 1, this.tasks.length];
      const phone = T.Mobile && T.Mobile.on;
      const dot = `<span class="wt-dot" style="background:${U.hex(T.ELEMENTS[t.el].color)}"></span>`;
      const f = this.fbState;
      if (this.step >= 4 && f && f.kind === 'ok') {
        // telefonda Görev sekmesine geçilsin diye kart hedeflenir; masaüstünde düğme zaten şeritte
        T.App.task({ step: st, kind: 'ok', kicker: 'Görev tamamlandı', target: phone ? this.side : null, tag: false,
          text: f.title, hint: f.text, actions: (f.actions || []).map((x) => this._btn(x)) });
        return;
      }
      const P = [
        { target: this.pBefore, act: I ? `${cap(I.na)} dokun` : `${cap(t.name)} atomunu içeren taneciğe dokun` },
        { target: this.pBefore, act: `▶ Oynat: işaretli ${I ? 'iyonu' : 'atomu'} gözünle takip et` },
        { target: this.pAfter, act: I ? `${I.f} şimdi nerede? Ona dokun` : 'Atom şimdi hangi tanecikte? Ona dokun' }
      ][Math.min(2, this.step - 1)];
      T.App.task({ step: st, target: P.target,
        text: phone ? P.act : `${cap(I ? I.nun : t.name + ' atomunun')} izini sür ${dot}`,
        hint: 'Adımlar soldaki görev kartında.' });
    },
    _btn(a) {
      const b = h('button.btn.sm' + (a.cls || ''), { text: a.text });
      b.addEventListener('click', a.onclick);
      return b;
    },
    /** Dönüt görev kartında. actions: [{text, cls, onclick}].
        Doğru takipte düğme masaüstünde yeşil şeritte; kartta yalnızca telefonda görünür. */
    fb(kind, title, text, actions) {
      this.fbEl.innerHTML = '';
      const d = h('div.feedback.' + kind, { html: (title ? '<b>' + title + '</b>' : '') + text });
      this.fbEl.appendChild(d);
      if (actions && actions.length) this.fbEl.appendChild(h('div.trk-acts' + (kind === 'ok' ? '.in-strip' : ''), null, ...actions.map((a) => this._btn(a))));
      this.fbState = { kind, title, text, actions };
      this.strip();
    },
    clearMarks() {
      (this.bGroups || []).concat(this.aGroups || []).forEach((g) => {
        Mol.setHighlight(g, false);
        g.traverse((o) => { if (o.userData && o.userData.ring) o.parent.remove(o); });
        g.userData.atoms.forEach((m) => { if (m.userData.prevMat) { m.material = Mol.atomMaterial(m.userData.el); m.userData.prevMat = null; } m.children.slice().forEach((c) => { if (c.userData.ring) m.remove(c); }); });
      });
    },
    pickBefore(hit) {
      if (this.step !== 1 || !hit || !hit.group) return;
      const t = this.tasks[this.ti];
      const g = hit.group;
      const sp = T.SPECIES[g.userData.sid];
      const idx = sp.atoms.findIndex((a) => a.el === t.el), I = this.ion;
      if (I && g.userData.sid !== t.from) {
        T.Audio.error();
        this.fb('warn', 'Aradığın iyon bu değil', `<b>${T.speciesLabel(g.userData.sid)}</b> taneciğine dokundun. Etiketlere bak ve <b>${I.f}</b> iyonunu bul.`);
        this._warn('b', `✗ Bu ${T.speciesLabel(g.userData.sid)}. ${I.f} etiketini ara.`);
        return;
      }
      if (idx < 0) {
        T.Audio.error();
        this.fb('warn', 'Bu tanecikte yok', `<b>${T.speciesLabel(g.userData.sid)}</b> taneciğinde ${t.name} atomu yok. Renk anahtarına bak ve ${t.name} atomu içeren taneciği bul.`);
        this._warn('b', `✗ ${T.speciesLabel(g.userData.sid)} içinde ${t.name} yok. Renk anahtarına bak.`);
        return;
      }
      T.Audio.click();
      this.chosenB = g.userData.index;
      Mol.markAtom(g.userData.atoms[idx], 0xffd84a);
      this.mapInfo = this.rearr.track({ bi: this.chosenB, el: t.el });
      this.step = 2;
      this._played = false;
      this.pbtns.hidden = false;
      this.arrow.set('ready', '▶ hazır');
      this.renderSide();
      // oynatma çubuğu belirdi: kadraj alttaki çubuk ve yazı için yer açsın
      requestAnimationFrame(() => this.vb.fit(false, this.rearr.fitBoth()));
      this.fb('info', I ? 'İyon işaretlendi' : 'Atom işaretlendi', `${!I ? `${T.speciesLabel(g.userData.sid)} içindeki ${t.name} atomu` : I.one ? `${cap(I.nm)} (${I.f})` : `${cap(I.nun)} ${t.name} atomu`} sarı halkayla işaretlendi. Şimdi aynı kartta <b>▶ Oynat</b> düğmesine bas ve onu gözünle takip et.`);
      this.playBtn.classList.add('pulse');
    },
    play() {
      if (!this.rearr) return;
      if (this._late) { this._late = false; this.playBtn.textContent = '▶ Tekrar izle'; if (this.rearr.playing) { this.rearr.finish(); return; } }
      this.playBtn.classList.remove('pulse');
      if (this.noteEl) { this.noteEl.remove(); this.noteEl = null; }
      this.rewinding = false;
      if (this.rearr.t >= 1) this.rearr.seek(0);
      this.showAnim(true);
      this.arrow.set('run', 'oynuyor…');
      const R = this.rearr;
      R.play(() => this.onPlayed());
      // yavaş cihazda canlandırma gecikirse sonuç beklenmeden açılabilir
      clearTimeout(this._gec);
      this._gec = setTimeout(() => { if (this.rearr === R && R.playing && this.playBtn.isConnected) { this._late = true; this.playBtn.textContent = 'Sonucu göster'; } }, 8500);
      this.paintCaps();
    },
    /** Canlandırma sona ulaştı: kart son durumda kalır (başa dönüşü öğrenci "↺ Başa dön" ile seçer) */
    onPlayed() {
      if (this._late) { this._late = false; this.playBtn.textContent = '▶ Tekrar izle'; }
      this._played = true;
      if (this.step === 2) {
        this.step = 3; this.renderSide(); this._afterFirstPlay();
        // kısa dikey telefonda kartlar kayar: seçim yapılacak kart görünür olsun
        const tr = this.pAfter.closest('.track-a');
        if (tr && getComputedStyle(tr).overflowY === 'auto' && tr.scrollHeight > tr.clientHeight + 4) requestAnimationFrame(() => tr.scrollTo({ top: tr.scrollHeight, behavior: this._rm ? 'auto' : 'smooth' }));
      }
      this._restArrow();
      this.paintCaps();
      this._phase();
    },
    /** İlk izlemeden sonra: sıra Sonra kartında */
    _afterFirstPlay() {
      this.playBtn.textContent = '▶ Tekrar izle';
      if (this.mapInfo && this.mapInfo.lost) {
        const I = this.ion;
        this.fb('bad', I ? 'İyon kayboldu mu?' : 'Atom kayboldu mu?', `İşaretli ${I ? 'iyon' : 'atom'} tepkime sonrasında hiçbir taneciğe gitmedi ve kayboldu. Gerçekte <b>atomlar yok olamaz</b>! Modelinin tepkime sonrası bölümünde ${I ? this.tasks[this.ti].name + ' içeren' : 'bu atomu içeren'} bir tanecik eksik. Bunu 4. aşamada sınayıp düzelteceksin.`,
          [{ text: '← Modelini düzelt', onclick: () => T.App.go(2) }, { text: 'Devam et', cls: '.primary', onclick: () => this.finishTask(false) }]);
      } else this.fb('info', 'Şimdi sen bul', 'Animasyonu istediğin kadar tekrar izleyebilir ya da kaydırıcıyla ileri geri sarabilirsin. Sonra <b><span class="sn r-after">2</span>Tepkime sonrası</b> kartında ' + (this.ion ? 'işaretli iyonu bul ve dokun.' : 'atomun bulunduğu taneciğe dokun.'));
    },
    pickAfter(hit) {
      if (this.step !== 3 || !hit || !hit.group) return;
      const t = this.tasks[this.ti];
      const g = hit.group;
      const target = this.mapInfo ? this.mapInfo.afterIndex : -1;
      if (target < 0) return;
      const ok = g.userData.index === target || g.userData.sid === this.aIds[target];
      if (ok) {
        T.Audio.success();
        Mol.setHighlight(g, true, Mol.HL_TRACK);
        const idx = T.SPECIES[g.userData.sid].atoms.findIndex((a) => a.el === t.el);
        if (idx >= 0) Mol.markAtom(g.userData.atoms[idx], 0xffd84a);
        const lb = T.speciesLabel(g.userData.sid), lb0 = T.speciesLabel(this.bIds[this.chosenB]);
        // şeritte: başlık = ne oldu, alt satır = ne öğrendin
        const I = this.ion, sp = T.SPECIES[g.userData.sid], same = g.userData.sid === t.from;
        let title = `Aynı ${t.name} atomu şimdi ${lb} taneciğinde.`;
        let txt = 'Atom yok olmadı, yeni atom oluşmadı; atomlar <b>yeniden düzenlendi</b>.';
        let dc = `<b>${lb}</b> içindeki ${t.name}, başlangıçta <b>${lb0}</b> içindeydi.`;
        if (I && same) { // iyon değişmedi; seyirci değilse bu yalnızca öğrencinin taslağıdır
          title = t.spectator ? `${cap(I.nm)} değişmeden kaldı.` : `Taslak modelinde ${I.nm} değişmeden kaldı.`;
          txt = t.spectator ? `${I.f}, tepkime öncesinde ve sonrasında aynı iyon olarak çözeltide bulunur. Tepkimeye doğrudan katılmadığı için <b>seyirci iyondur</b>.` : ASK4;
          dc = `<b>${I.f}</b>: önce de sonra da aynı iyon.`;
        } else if (I && !t.spectator && this.r.after[g.userData.sid]) { // çökelek: iyon katının yapısına girdi
          const md = this.r.simple ? 'modeldeki ' : '';
          title = `${cap(I.nm)} şimdi ${md}${lb} katısında.`;
          txt = 'İyon yok olmadı; öteki iyonlarla birlikte <b>katının yapısına katıldı</b>.';
          dc = `<b>${I.f}</b> önce çözeltideydi, şimdi ${md}<b>${lb}</b> katısında.`;
        } else if (I) { // taslakta iyon başka bir taneciğe geçmiş: gerçek tepkimeymiş gibi anlatılmaz
          title = `Taslak modelinde ${I.nm} ${lb} ${sp.kind === 'crystal' ? 'katısına' : 'taneciğine'} geçti.`;
          txt = ASK4;
          dc = `Taslağında <b>${I.f}</b>, <b>${lb}</b> içinde.`;
        } else if (t.spectator) { // taslakta seyirci iyon baştan yok (ör. HCl molekülü çizilmiş)
          const one = sp.kind === 'ion' && sp.atoms.length === 1;
          title = one ? `Taslak modelinde ${t.name} önce ${lb0} içindeydi, şimdi ${lb} iyonu.` : `Taslak modelinde ${t.name} atomu şimdi ${lb} taneciğinde.`;
          txt = ASK4;
          if (one) dc = `Önce <b>${lb0}</b> içindeydi, şimdi <b>${lb}</b> iyonu.`;
        }
        this._doneCap = `<span class="ev">${dc}</span>`;
        this.step = 4;
        this.arrow.set('ok', I ? '✓ aynı iyon' : '✓ aynı atom');
        this.pAfter.classList.add('trk-done');
        this.renderSide();
        this.fb('ok', title, txt, [{ text: this.ti + 1 < this.tasks.length ? 'Sonraki görev\u00a0→' : 'Aşamayı tamamla\u00a0→', cls: '.success', onclick: () => this.finishTask(true) }]);
      } else {
        T.Audio.error();
        if (this.ion) {
          this.fb('warn', 'Tekrar izle', `Sarı halkalı ${this.ion.f} <b>${T.speciesLabel(g.userData.sid)}</b> taneciğine gitmedi. <b>▶ Tekrar izle</b> ile sarı halkayı takip et.`);
          this._warn('a', `✗ ${this.ion.f} buraya gitmedi. ▶ Tekrar izle.`);
          return;
        }
        const has = T.SPECIES[g.userData.sid].atoms.some((a) => a.el === t.el);
        this.fb('warn', 'Tekrar izle', has
          ? `<b>${T.speciesLabel(g.userData.sid)}</b> taneciğinde de ${t.name} var ama işaretli atom buraya gitmedi. <b>▶ Tekrar izle</b> ile sarı halkayı takip et.`
          : `<b>${T.speciesLabel(g.userData.sid)}</b> taneciğinde hiç ${t.name} atomu yok. İşaretli atomun nereye gittiğini tekrar izle.`);
        this._warn('a', has ? `✗ İşaretli atom ${T.speciesLabel(g.userData.sid)} taneciğine gitmedi. ▶ Tekrar izle.` : `✗ ${T.speciesLabel(g.userData.sid)} içinde ${t.name} yok. ▶ Tekrar izle.`);
      }
    },
    finishTask(ok) {
      this.results.push(ok);
      S.data.trackLog = this.results; S.data.trackSig = S.modelSig(); S.save();
      this._doneCap = '';
      if (this.ti + 1 < this.tasks.length) { this.ti++; this.startTask(); if (this._kb) this._keyNext(); return; }
      T.App.complete(3);
      const spect = this.tasks.some((x) => x.spectator); // amonyak dumanında başlangıçta iyon yoktur
      this._clearSide();
      this.side.appendChild(h('h3', { html: '✅ Atom ve iyon takibi tamamlandı' }));
      this.side.appendChild(h('div.feedback.ok', { html: '<b>Ne öğrendin?</b>Kimyasal tepkimelerde <b>atom türleri</b> ve <b>her türün toplam atom sayısı</b> korunur. Atomlar farklı biçimlerde bir araya gelerek yeni kimyasal türler oluşturabilir. <b>Toplam elektriksel yük</b> de korunur.' + (spect ? ' Bazı iyonlar ise hiç değişmeden çözeltide kalır.' : '') + (T.gasNote(S.reaction) ? '<br>' + T.gasNote(S.reaction) : '') }));
      const nb = h('button.btn.success.block.pulse.trk-acts.in-strip', { text: 'Modeli sına\u00a0→' });
      nb.addEventListener('click', () => T.App.go(4));
      this.side.appendChild(nb);
      this.arrow.set('ok', '✓ tamamlandı');
      this.capB.innerHTML = ''; this.capA.innerHTML = '';
      const go4 = h('button.btn.sm.success', { text: 'Modeli sına\u00a0→' });
      go4.addEventListener('click', () => T.App.go(4));
      T.App.task({ step: [this.tasks.length, this.tasks.length], kind: 'ok', kicker: 'Aşama tamamlandı', target: T.Mobile && T.Mobile.on ? this.side : null, tag: false,
        text: 'Atom ve iyon takibi tamamlandı: atomlar yok olmadı, yeniden düzenlendi.',
        hint: 'Tepkimeye katılan taneciklerde bağlar değişebilir, atomlar yeniden düzenlenir.' + (spect ? ' Bazı iyonlar değişmeden kalır.' : ''),
        actions: [go4] });
    },
    /** ⓘ düğmesi + gövdeye taşınan açılır kutu (3B tuvalin üstünde kalsın) */
    _noteBtn() {
      const b = h('button.trk-ni', { type: 'button', 'aria-label': 'Canlandırma hakkında', 'aria-expanded': 'false', title: 'Canlandırma hakkında', text: 'ⓘ' });
      const pop = h('div.mn-pop.trk-pop', { role: 'note', hidden: true, html: '<b>Canlandırma hakkında:</b> ' + ANIM_NOTE });
      document.body.appendChild(pop);
      const set = (on) => {
        pop.hidden = !on; b.setAttribute('aria-expanded', String(on));
        if (on) { const r = b.getBoundingClientRect(), W = Math.min(420, innerWidth - 16); pop.style.width = W + 'px'; pop.style.left = U.clamp(r.left - 8, 8, innerWidth - W - 8) + 'px'; pop.style.top = (r.bottom + 8) + 'px'; pop.style.bottom = 'auto'; }
      };
      b.addEventListener('click', (e) => { e.stopPropagation(); set(pop.hidden); });
      const off = (e) => { if (!pop.hidden && e.target !== b && !pop.contains(e.target)) set(false); };
      const esc = (e) => { if (e.key === 'Escape') set(false); };
      document.addEventListener('pointerdown', off); document.addEventListener('keydown', esc);
      this._noteOff = () => { pop.remove(); document.removeEventListener('pointerdown', off); document.removeEventListener('keydown', esc); };
      return b;
    },
    leave() { if (this._noteOff) { this._noteOff(); this._noteOff = null; } clearTimeout(this._backTmr); if (this.rearr) { this.rearr.dispose(); this.rearr = null; } }
  };
  const _kp = new THREE.Vector3(), _kq = new THREE.Vector3();
  const _q3 = new THREE.Quaternion(), _cam3 = new THREE.Quaternion();
  function cap(s) { return s.charAt(0).toLocaleUpperCase('tr-TR') + s.slice(1); }
  /** Özet için: tamamlanan n izleme görevinin kaçı atom, kaçı iyon ("1 atom, 1 iyon") */
  T.trackKinds = (r, n) => {
    const L = r.track.slice(0, n), ion = L.filter((t) => ionOf(t, [t.from])).length;
    return [[L.length - ion, 'atom'], [ion, 'iyon']].filter((x) => x[0]).map((x) => x.join(' ')).join(', ');
  };
  T.Stage3 = Stage3;
})(window.TUY);
