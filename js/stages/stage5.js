/* AŞAMA 5 — Üç gösterim: makroskobik, tanecik (mikroskobik) ve sembolik gösterim birbirine bağlı.
   Bir gösterimde bir öğe seçilince diğer iki gösterimde karşılığı vurgulanır. */
(function (T) {
  'use strict';
  const U = T.U, h = U.h, S = T.State, Mol = T.Mol, V = () => T.Viewer;

  const STATE_TEXT = { k: 'katı', s: 'sıvı', g: 'gaz', suda: 'suda çözünmüş (sulu çözelti)' };

  /** Bir panele "tepkime öncesi → tepkime sonrası" tanecik görünümü yerleştirir; grupları döndürür. */
  function microPair(p, before, after, opts) {
    const groups = [];
    const horiz = !!(opts && opts.horiz);
    const expand = (ms) => { const o = []; Object.keys(ms).forEach((s) => { for (let i = 0; i < ms[s]; i++) o.push(s); }); return o; };
    const mk = (ms, side) => {
      const gs = expand(ms).map((sid) => { const g = Mol.build(sid, { labelH: 0.5 }); g.userData.pickable = true; g.userData.side = side; return g; });
      const pos = Mol.layout(gs, { gap: 0.6, aspect: horiz ? 1.0 : 1.8, jitter: false });
      let mn = 1e9, mx = -1e9, bot = 1e9, top = -1e9;
      pos.forEach((q, i) => { const rr = gs[i].userData.radius; mn = Math.min(mn, q.x - rr); mx = Math.max(mx, q.x + rr); bot = Math.min(bot, q.y - rr - 0.5); top = Math.max(top, q.y + rr); });
      if (!pos.length) { mn = 0; mx = 0; top = 0; bot = 0; }
      return { gs, pos, mn, mx, top, bot };
    };
    // Dikey düzen: üstte tepkime öncesi, altta tepkime sonrası, arada aşağı ok.
    // horiz (yatay telefonda geniş-kısa kart): solda öncesi, sağda sonrası, arada sağa ok
    const B = mk(before, 'r'), A = mk(after, 'p');
    const tel = document.documentElement.classList.contains('phone-l');
    const gap = tel && !horiz ? 3.2 : 2.0; // telefonda grup başlıkları büyür, araya pay
    let offB, offA;
    if (horiz) {
      offB = new THREE.Vector3(-B.mx - gap / 2, -(B.top + B.bot) / 2, 0);
      offA = new THREE.Vector3(-A.mn + gap / 2, -(A.top + A.bot) / 2, 0);
    } else {
      offB = new THREE.Vector3(-(B.mn + B.mx) / 2, gap / 2 - B.bot, 0);
      offA = new THREE.Vector3(-(A.mn + A.mx) / 2, -gap / 2 - A.top - 0.55, 0);
    }
    B.gs.forEach((g, i) => { g.position.copy(B.pos[i]).add(offB); p.root.add(g); groups.push(g); });
    A.gs.forEach((g, i) => { g.position.copy(A.pos[i]).add(offA); p.root.add(g); groups.push(g); });
    const mat = new THREE.MeshBasicMaterial({ color: 0x9fb7d4 });
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.75, 12), mat);
    shaft.userData.noPick = true;
    const head = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.32, 16), mat);
    head.userData.noPick = true;
    if (horiz) { shaft.rotation.z = Math.PI / 2; shaft.position.x = -0.3; head.rotation.z = -Math.PI / 2; head.position.x = 0.22; }
    else { shaft.position.y = 0.3; head.rotation.z = Math.PI; head.position.y = -0.22; }
    p.root.add(shaft); p.root.add(head);
    const topY = Math.max(offB.y + B.top, offA.y + A.top) + (horiz ? 0.6 : 0.4);
    // yan yana düzende sahne daha geniş görünür; grup başlıkları okunsun diye büyük
    const lh = horiz ? 0.75 : 0.55;
    const lb = Mol.label('Tepkime öncesi', { h: lh, bg: 'rgba(30,60,100,0.85)' });
    const la = Mol.label('Tepkime sonrası', { h: lh, bg: 'rgba(30,60,100,0.85)' });
    if (horiz) { lb.position.set(offB.x + (B.mn + B.mx) / 2, topY, 0); la.position.set(offA.x + (A.mn + A.mx) / 2, topY, 0); }
    else { lb.position.set(0, offB.y + B.top + 0.5, 0); la.position.set(0, offA.y + A.top + 0.5, 0); }
    p.root.add(lb); p.root.add(la);
    // Telefonda bu iki yazı ekranda 12 pikselin altına inmesin. Kart çok darsa (yatay Görev 3) sahnedeki yazı yerine
    // kart başlığının yanında kısa "Önce / Sonra" görünür (style.css .mk-os).
    if (tel) {
      const kart = p.el.parentElement, y0 = [lb.position.y, la.position.y];
      if (horiz && kart && !kart.querySelector('.mk-os')) kart.appendChild(T.U.h('div.mk-os', null, T.U.h('span', { text: 'Öncesi' }), T.U.h('span', { text: 'Sonrası' })));
      p.onUpdate(() => {
        const H = p.el.clientHeight, W = p.el.clientWidth;
        if (!H) return;
        const dar = horiz && W < (p.el.closest('.k3a') ? 480 : 300); // Görev 2'de uzun yazı kart başlığını örtmesin
        if (kart) kart.classList.toggle('mk-dar', dar);
        const u = 2 * p.camera.position.distanceTo(p.center) * Math.tan(p.camera.fov * Math.PI / 360) / H; // 1 pikselin sahnedeki boyu
        const b = Math.max(lh, 18.5 * u);
        [lb, la].forEach((s, i) => { s.visible = !dar; const k = s.scale.x / s.scale.y; s.scale.set(b * k, b, 1); s.position.y = y0[i] + (b - lh) / 2; });
      });
    }
    // vurgu (Mol.setHighlight/setDim): seçilen tanecik yumuşakça %7 büyür, nabız yok
    p.onUpdate((dt, t) => {
      groups.forEach((g, i) => {
        if (T.SPECIES[g.userData.sid].kind !== 'crystal') g.rotation.y = Math.sin(t * 0.5 + i) * 0.4;
        const s = g.scale.x, want = g.userData.hl ? 1.07 : 1;
        if (Math.abs(want - s) > 0.001) g.scale.setScalar(s + (want - s) * Math.min(1, dt * 10));
      });
    });
    const box = new THREE.Box3();
    groups.forEach((g) => box.expandByPoint(g.position.clone().addScalar(g.userData.radius)).expandByPoint(g.position.clone().addScalar(-g.userData.radius)));
    // etiket tanecikten geniş olabilir: dar kartta kenardaki etiket kesilmesin
    if (!horiz) groups.forEach((g) => g.traverse((o) => { if (o.isSprite) { const w = o.scale.x / 2 + 0.4; box.expandByPoint(new THREE.Vector3(g.position.x - w, g.position.y, 0)); box.expandByPoint(new THREE.Vector3(g.position.x + w, g.position.y, 0)); } }));
    box.expandByPoint(lb.position.clone().add(new THREE.Vector3(0, lh * 0.5 + (tel ? 0.5 : 0.12), 0)));
    box.expandByPoint(new THREE.Vector3(box.min.x, box.min.y - 0.5, 0));
    p.fit(true, box);
    return groups;
  }

  /** Denklem terimleri listesi (katalizör dahil) */
  function eqTerms(r) {
    const e = r.eq;
    const out = [];
    e.r.forEach((t, i) => out.push(Object.assign({ side: 'r', i, key: 'r' + i }, t)));
    e.p.forEach((t, i) => out.push(Object.assign({ side: 'p', i, key: 'p' + i }, t)));
    if (e.cat) out.push(Object.assign({ side: 'r', i: 0, key: 'cat', cat: true, c: 1, s: 'suda' }, e.cat));
    return out;
  }

  /** Statik denklem öğesi (tıklanabilir terimler). onPick(term) */
  /** Net iyon denklemi: iki yanda aynı kalan (seyirci) tanecikler çıkarılır. İyon kalmıyorsa boş döner. */
  function netIon(r) {
    const net = (x, y) => Object.keys(x).map((id) => [id, x[id] - (y[id] || 0)]).filter((e) => e[1] > 0);
    const b = net(r.before, r.after), a = net(r.after, r.before);
    if (!b.some(([id]) => T.SPECIES[id].kind === 'ion')) return '';
    const st = (s) => (s.kind === 'ion' ? 'suda' : s.kind === 'crystal' ? 'k' : s.gas ? 'g' : 's');
    const side = (l) => l.map(([id, n]) => (n > 1 ? n : '') + T.SPECIES[id].f + '<sub>(' + st(T.SPECIES[id]) + ')</sub>').join(' + ');
    return side(b) + ' → ' + side(a);
  }
  T.netIon = netIon;
  /** Net iyon denkleminde yazılmayan (seyirci) iyonların çözeltide durduğunu söyleyen kısa not */
  function netNot(r) {
    const l = Object.keys(r.before).filter((id) => r.after[id] && T.SPECIES[id].kind === 'ion').map((id) => T.SPECIES[id].f).sort((a, b) => b.endsWith('⁺') - a.endsWith('⁺')); // önce katyon
    return l.length ? '<small>' + l.join(' ve ') + ' burada yazılmaz, ama çözeltide bulunur.</small>' : '';
  }
  function renderEquation(el, r, onPick) {
    el.innerHTML = '';
    const termEls = {};
    const terms = eqTerms(r);
    const term = (t) => {
      const b = h('button.eq-term', { title: onPick ? 'Dokun: diğer gösterimlerde karşılığını gör' : '' },
        t.c > 1 ? h('span.c', { text: String(t.c) }) : null, t.f, h('span.st', { text: '(' + t.s + ')', title: '(' + t.s + '): ' + (STATE_TEXT[t.s] || '') }));
      if (onPick) b.addEventListener('click', () => onPick(t)); else b.disabled = true;
      termEls[t.key] = b;
      return b;
    };
    const rs = terms.filter((t) => t.side === 'r' && !t.cat), ps = terms.filter((t) => t.side === 'p');
    // işaret, sonraki terimle tek parça: satır kırılsa da + ve → terimden ayrılmaz
    const plus = (t) => h('span.eq-glue', null, h('span.eq-op', { text: '+' }), term(t));
    rs.forEach((t, i) => el.appendChild(i ? plus(t) : term(t)));
    const arrow = h('span.eq-arrow', null, '→');
    const catT = terms.find((t) => t.cat);
    if (catT) {
      const cb = h('button.eq-term.eq-cat', { title: 'Tepkimeyi hızlandıran ama harcanmayan madde (katalizör)' }, catT.f);
      if (onPick) cb.addEventListener('click', () => onPick(catT)); else cb.disabled = true;
      termEls.cat = cb;
      arrow.insertBefore(cb, arrow.firstChild);
    }
    ps.forEach((t, i) => el.appendChild(i ? plus(t) : h('span.eq-glue', null, arrow, term(t))));
    return termEls;
  }

  /** Doğru yanıtın gerekçesi: soru ve üç seçenek [metin, yanlışsa dönüt]. Gözlem tek başına maddeyi belirlemez.
      Üç seçenek aynı kalıpta ve benzer uzunlukta: doğru yanıt biçiminden anlaşılmasın (öğretmen raporu, 29 Aralık 2026). */
  function whyOf(r) {
    const a = r.quiz.ans, L = T.speciesLabel(a), F = L.replace(/\(k\)$/, '');
    const onceVar = `Tanecik kartında tepkime öncesine bak: ${L} orada yok.`;
    if (r.obs.type === 'heat') return { q: 'Oluşan taneciğin H₂O olduğunu nasıl belirledin?', o: [
      ['Tanecik modeli H⁺ ile OH⁻ iyonlarından H₂O oluştuğunu gösterir.'],
      ['Artışın büyüklüğü oluşan yeni taneciğin H₂O olduğunu gösterir.', 'Sıcaklık artışı bir değişim olduğunu gösterir, hangi taneciğin oluştuğunu göstermez. Tepkime öncesi ile sonrasını karşılaştır.'],
      ['Tanecik modeli Na⁺ ile Cl⁻ iyonlarından H₂O oluştuğunu gösterir.', 'Na⁺ ve Cl⁻ tepkime öncesinde de sonrasında da var; değişmeden kalıyorlar.']] };
    if (T.SPECIES[a].gas) return { q: `Bu gazın ${L} olduğunu nasıl belirledin?`, o: [
      [`Denklemdeki (g) simgesi oluşan gazın ${L} olduğunu gösterir.`],
      [`Kabarcıkların görünüşü oluşan gazın ${L} olduğunu gösterir.`, 'Kabarcık yalnız bir gaz çıktığını gösterir, hangi gaz olduğunu göstermez. Denklemdeki hâl yazılarına bak.'],
      [`Tanecik modeli tepkimeden önce de ${L} olduğunu gösterir.`, onceVar]] };
    if (r.before.NH3) return { q: `Dumanın ${L} olduğunu nasıl belirledin?`, o: [
      [`Denklemdeki (k) simgesi dumanın katı ${F} olduğunu gösterir.`],
      [`Dumanın beyaz görünüşü onun katı ${F} olduğunu gösterir.`, 'Görünüş, dumanın hangi madde olduğunu tek başına göstermez. Denklemdeki hâl yazılarına bak.'],
      ['Denklemdeki (g) simgesi dumanın gaz NH₃ olduğunu gösterir.', 'Beyaz duman gaz değil, havada asılı çok küçük katı taneciklerdir. Denklemde katı olan maddeye bak.']] };
    const bu = r.simple ? 'modeldeki' : 'oluşan';
    return { q: `${r.simple ? 'Modeldeki' : 'Bu'} katının ${L} olduğunu nasıl belirledin?`, o: [
      [`Denklemdeki (k) simgesi ${bu} katının ${F} olduğunu gösterir.`],
      [`Çökeleğin görünüşü ${bu} katının ${F} olduğunu gösterir.`, 'Renk ve görünüş ipucu verir ama tek başına yetmez; benzer görünen başka katılar da vardır. Denklemdeki hâl yazılarına bak.'],
      [`Tanecik modeli tepkimeden önce de ${F} olduğunu gösterir.`, onceVar]] };
  }

  /* 5. aşama kaydı (S.data.s5): ilk = ilk yanıt, n = deneme, ok = doğruya ulaştı, ipucu = 0 yok · 1 kaptaki bölge söylendi · 2 "Bana göster",
     ger = gerekçe { ilk: ilk seçtiği cümle, n: deneme, ok }. Doğruya ulaşınca yanıt kaydı değişmez; aşamadan çıkıp dönmek kaydı sıfırlamaz. */
  const kayit = () => S.data.s5 || (S.data.s5 = { ilk: '', n: 0, ok: false, ipucu: 0, ger: { ilk: '', n: 0, ok: false } });
  function yaz(k, v, dogru) { if (k.ok) return; if (!k.n) k.ilk = v; k.n++; k.ok = dogru; S.save(); }
  const IPUCU = ['kullanılmadı', 'kaptaki bölge söylendi', '“Bana göster” kullanıldı'];
  /** Özet ve rapor için; eski kayıtlarda (ayrıntı yok) null */
  T.s5Ozet = (d, r) => {
    const k = d.s5;
    if (!k || !k.ok) return null;
    const den = (x) => x.n === 1 ? 'ilk denemede doğru' : x.n + '. denemede doğru';
    const bag = k.n === 1 && !k.ipucu, tam = bag && k.ger.n === 1;
    return { tam, etiket: tam ? 'bağımsız' : bag ? 'gerekçede destekli' : 'destekli',
      satir: [['İlk yanıt', T.speciesLabel(k.ilk) + (k.ilk === r.quiz.ans ? ' (doğru)' : ' (yanlış)')], ['Deneme sayısı', String(k.n)], ['İpucu', IPUCU[k.ipucu]],
        ['Gerekçe', k.ger.ok ? den(k.ger) : 'tamamlanmadı']],
      gerIlk: k.ger.n > 1 ? k.ger.ilk : '' };
  };

  const Stage5 = {
    enter(body) {
      this.body = body;
      const r = S.reaction;
      this.r = r;
      this.seen = new Set(S.data.done[5] ? [] : S.data.seen5 || []); // yarıda bırakılınca dokunulan terimler durur
      this.sel = null;
      this.quizShown = false;
      this.locked = false; // soru açıkken ilk yanıta kadar vurgu yok

      this.macroEl = h('div.mpanel', null, h('div.pempty', { text: '' }));
      this.microEl = h('div.mpanel.aq', null, h('div.pempty', { text: '' }));
      // Önce / Sonra seçimi makro kartın sağ üst köşesinde küçük bir anahtar
      this.macroBtns = h('div.target-switch.s5-ms', null,
        h('button.btn.sm.ghost', { 'data-s': 'before', text: 'Tepkime öncesi', title: 'Karıştırmadan önce' }),
        h('button.btn.sm.ghost', { 'data-s': 'after', text: 'Tepkime sonrası', title: 'Karıştırdıktan sonra' }));
      this.macroBtns.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => this.setMacroState(b.dataset.s)));
      this.eqEl = h('div.equation');
      this.infoEl = h('div.sel-info', { html: 'Bir terime, kaptaki bir bölgeye ya da bir taneciğe dokun.' });
      this.progressEl = h('div.s5-prog');
      // Soru: Sembolik kartın altında çerçeveli blok (soru aşamasına kadar gizli)
      this.quizEl = h('div.s5-q', { hidden: true });
      this.wrongs = 0;

      // Sade başlıklar: kartın sol üstünde renkli noktalı küçük etiket (rep-h; telefonda sekme adı da buradan)
      const tabletP = document.documentElement.classList.contains('phone-p') && window.innerWidth >= 700;
      this._mYan = false; this._mMatch = null; this.microPanel = null;
      const lbl = (cls, t) => h('div.rep-h.' + cls, null, h('b', { text: t }));
      const colMacro = h('div.rep-col', null, lbl('macro', 'Makroskobik'), this.macroBtns, this.macroEl);
      const colMicro = h('div.rep-col', null, lbl('micro', 'Tanecik'), this.microEl);
      T.Viewer.buyut(colMicro, { degis: (on, tam) => { if (tam || (!on && this._mYan)) this.microKur(on || tabletP); this._mYan = tam; } });
      const colSym = h('div.rep-col', null, lbl('sym', 'Sembolik'),
        h('div.sym-panel', null, this.eqEl, this.progressEl, this.infoEl, this.quizEl));
      body.appendChild(h('div.grid-three.s5', null, colMacro, colMicro, colSym));

      this.macroPanel = V().addPanel(this.macroEl, {
        near: 0.005, minDist: 0.1, labelRoom: 0, fitPad: 1.05,
        onPick: (hit) => {
          const key = this.macro.pickKey(hit);
          if (!key) return;
          const side = this.macro.state === 'before' ? 'r' : 'p';
          const t = eqTerms(r).find((x) => x.side === side && x.m === key);
          this.select(t || { side, m: key, onlyMacro: true });
        }
      });
      this.macro = new T.MacroView(this.macroPanel, r, 'before');

      this.microKur = (yan) => {
      if (this.microPanel) V().removePanel(this.microPanel);
      this.microPanel = V().addPanel(this.microEl, {
        fitPad: 1.08,
        onPick: (hit) => {
          if (!hit || !hit.group) return;
          const side = hit.group.userData.side, sid = hit.group.userData.sid;
          const t = eqTerms(r).find((x) => x.side === side && x.sp.indexOf(sid) >= 0);
          this.select(t || { side, sp: [sid], onlyMicro: true });
        }
      });
      // dikey tablette (iPad) tanecik kartı geniş: öncesi solda, sonrası sağda; başlıklar büyük ve okunur (H4, 2026-12-17)
      // (kart bu anda henüz yerleşmediği için ölçülemez; karar ekran genişliğinden)
      // yatay telefonda kart tam ekran büyüyünce de yan yana dizilir; seçili terimin vurgusu korunur
      this.microGroups = microPair(this.microPanel, r.before, r.after, { horiz: yan });
      if (this._mMatch) this.focusMicro(this._mMatch);
      };
      this.microKur(tabletP);

      this.termEls = renderEquation(this.eqEl, r, (t) => this.select(t));
      this.seen.forEach((k) => { if (this.termEls[k]) this.termEls[k].classList.add('seen'); });
      // denklemin hangi olayı anlattığı (ör. amonyak: kabın ağzı) ve kaptaki ayrı olay
      if (r.eq.tag) this.eqEl.before(h('div.eq-tag', { text: r.eq.tag }));
      if (r.eq.inner) this.eqEl.after(h('div.eq-in', { html: '<span>' + r.eq.inner.label + ':</span> ' + r.eq.inner.html }));
      const net = netIon(r);
      this.netEl = null;
      if (net) {
        this.netEl = h('div.eq-in.net', { html: '<span>Net iyon denklemi:</span> ' + net + netNot(r) });
        // sorunun cevabını söylemesin: yanıttan sonra görünür
        this.netEl.hidden = !S.data.done[5];
        this.eqEl.after(this.netEl);
      }
      this.setMacroState('before');
      this.renderProgress();
    },

    /** Telefon dikeyde kartlar alt alta kayar: öğenin altı görünür alanda kalsın (yalnızca kartların kabı kayar) */
    _reveal(el) {
      const sc = el && el.closest('.grid-three');
      if (!sc || sc.scrollHeight <= sc.clientHeight + 1) return;
      const r = el.getBoundingClientRect(), s = sc.getBoundingClientRect();
      if (r.bottom > s.bottom - 4) sc.scrollTo({ top: sc.scrollTop + r.bottom - s.bottom + 8, behavior: 'smooth' });
    },

    setMacroState(s) {
      this.macro.setState(s);
      this.macroBtns.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.s === s));
      if (this.sel) this.macro.highlight(this.sel.side === (s === 'before' ? 'r' : 'p') ? this.sel.m : null);
    },

    /** Bütün vurguları kaldırır; kap "Sonra" hâlinde kalır */
    clearSel(info) {
      this.sel = null;
      Object.keys(this.termEls).forEach((k) => this.termEls[k].classList.remove('sel'));
      this.setMacroState('after');
      this.macro.highlight(null);
      this.focusMicro(() => false);
      this.infoEl.innerHTML = `<div class="s5-info1">${info}</div>`;
    },

    select(t, silent) {
      if (this.locked) { U.toast('Önce soruyu yanıtla; vurgular ilk yanıtından sonra açılır.'); return; }
      this.sel = t;
      if (!silent) T.Audio.click();
      Object.keys(this.termEls).forEach((k) => this.termEls[k].classList.toggle('sel', t.key === k));
      if (t.key) { this.seen.add(t.key); this.termEls[t.key].classList.add('seen'); if (!S.data.done[5]) { S.data.seen5 = [...this.seen]; S.save(); } }
      const want = t.side === 'r' ? 'before' : 'after';
      if (this.macro.state !== want) this.setMacroState(want);
      this.macro.highlight(t.m || null);
      const sp = t.sp || [];
      this.focusMicro((g) => g.userData.side === t.side && sp.indexOf(g.userData.sid) >= 0);
      this.infoEl.innerHTML = this.describe(t);
      this.renderProgress();
    },

    /* Sade bilgi: ad + Hâl + Kapta. Soru çıkınca (quizShown) tek satırlık hap olur. */
    describe(t) {
      const MT = T.MACRO_TEXT, one = this.quizShown;
      const pill = (parts) => `<div class="s5-info1">${parts.join('<span class="sep">·</span>')}</div>`;
      if (t.onlyMacro) return one ? pill([`<b>${MT[t.m] || t.m}</b>`, 'denklemde ayrı terim yok'])
        : `<div class="s5-nm">${MT[t.m] || t.m}</div><div class="s5-ln">Bu bölge denklemde ayrı bir terimle gösterilmez.</div>`;
      if (t.onlyMicro) return one ? pill([`<b>${T.speciesLabel(t.sp[0])}</b>`, 'denklemde ayrı terim yok'])
        : `<div class="s5-nm">${T.speciesLabel(t.sp[0])} <span>${T.SPECIES[t.sp[0]].name}</span></div><div class="s5-ln">Bu tanecik denklemde ayrı bir terim olarak yazılmaz.</div>`;
      const name = `${t.c > 1 ? t.c + ' ' : ''}${t.f}`;
      // bilimsel dipnot (tepkimeye özel ya da tanecik türüne bağlı): yalnızca ayrıntılı görünümde
      // denklemin üstünde etiket olan deneylerde (06, 12) yer dar: doğru yanıttan sonra not "ⓘ" ile açılır
      const r0 = this.r, nt = this.noteFor(t), note = !nt ? '' : r0.eq.tag && this.quizEl.classList.contains('done') ? `<div class="s5-nk">${T.more('Bilgi notu', nt)}</div>` : `<div class="s5-note"><span aria-hidden="true">ℹ️</span> <b>Bilgi notu:</b> ${nt}</div>`;
      if (t.cat) return one ? pill([`<b>${name}</b>`, 'katalizör']) + note
        :`<div class="s5-nm">${name}</div><div class="s5-ln"><b>Katalizör:</b> tepkimeyi hızlandırır ama harcanmaz; bu yüzden okun üstüne yazılır.</div>${note}`;
      const kap = t.m ? (MT[t.m] || t.m) : null;
      if (one) return pill([`<b>${name} (${t.s})</b>`, t.s === 'suda' ? 'sulu çözelti' : STATE_TEXT[t.s]].concat(kap ? [`Kapta: <b>${kap}</b>`] : [])) + note;
      let txt = `<div class="s5-nm">${name} <span>(${t.s})</span></div>`;
      txt += `<div class="s5-ln">Hâl: <b>${STATE_TEXT[t.s]}</b> · ${t.side === 'r' ? 'tepkimeye giren' : 'tepkimede oluşan / ortamda kalan'} madde</div>`;
      if (kap) txt += `<div class="s5-ln">👁 Kapta: <b>${kap}</b></div>`;
      return txt + note;
    },
    /** Terimin bilgi notu: önce tepkimenin kendi notu (r.notes[sid]), sonra tanecik türünün notu (SPECIES[sid].note) */
    noteFor(t) {
      const r = S.reaction, sp = t.sp || [];
      for (const id of sp) if (r && r.notes && r.notes[id]) return r.notes[id];
      for (const id of sp) if (T.SPECIES[id] && T.SPECIES[id].note) return T.SPECIES[id].note;
      return '';
    },

    renderProgress() {
      const keys = Object.keys(this.termEls || {});
      const n = keys.filter((k) => this.seen.has(k)).length;
      this.progressEl.innerHTML = `<span>${n < keys.length ? 'Terimlere dokun' : 'Terimler incelendi'}</span><span class="dots" aria-label="${n} / ${keys.length} terim incelendi">`
        + keys.map((k) => `<i class="${this.seen.has(k) ? 'on' : ''}"></i>`).join('') + '</span>';
      if (!this.quizShown && n < keys.length && !S.data.done[5]) {
        T.App.task({ target: this.eqEl.parentNode, step: [1, 2], text: `Denklemdeki bütün terimlere dokun (${n} / ${keys.length})`,
          hint: 'Dokunduğun terim kapta ve tanecik modelinde de vurgulanır. Üç gösterimin aynı şeyi nasıl anlattığına bak.' });
      }
      if ((n >= keys.length || S.data.done[5]) && !this.quizShown) this.showQuiz();
    },

    /* Soru: Sembolik kartın altında çerçeveli blok. Bilgi tek satıra iner, ilerleme noktaları gizlenir.
       İpucu iki basamaklı: 1. yanlışta cevabın kaptaki bölgesinin adı, 2. yanlıştan sonra "Bana göster". */
    showQuiz() {
      this.quizShown = true;
      this.wrongs = 0;
      const r = this.r, q = r.quiz;
      const el = this.quizEl;
      const phone = () => T.Mobile && T.Mobile.on;
      el.innerHTML = '';
      el.hidden = false;
      el.classList.remove('done');
      this.progressEl.hidden = true;
      if (S.data.done[5]) this.infoEl.innerHTML = this.sel ? this.describe(this.sel) : '';
      else {
        // bağımsız ölçme: cevap vurgulu kalmasın, ilk yanıta kadar terimlere dokunmak da vurgu açmasın
        this.clearSel('Vurgular ilk yanıtından sonra açılır');
        this.locked = true;
      }
      const opts = [];
      Object.keys(r.after).concat(Object.keys(r.before)).forEach((s) => { if (opts.indexOf(s) < 0) opts.push(s); });
      let list = opts.slice(0, 5);
      if (list.indexOf(q.ans) < 0) list[0] = q.ans;
      // soru gazı sorunca seçenekler de gaz olsun: iyonlar elenerek doğru bulunmasın
      if (T.SPECIES[q.ans].gas) list = ['CO2', 'O2', 'H2', 'HCl'];
      list = T.shuffleSeed(list, r.no + 3);
      // cevabın denklemdeki terimi ve kaptaki bölgesi (ipucu bunu söyler)
      const ansT = eqTerms(r).find((t) => t.side === 'p' && (t.sp || []).indexOf(q.ans) >= 0);
      const region = ansT && ansT.m ? (T.MACRO_TEXT[ansT.m] || ansT.m) : null;
      const hint = region
        ? `Sonra kabında <b>“${region}”</b> bölgesine dokun; tanecik kartında halkayla işaretlenen tanecik cevaptır.`
        : 'Okun sağındaki terimlere dokun; tepkimeden önce olmayan, yeni oluşan tanecik hangisi?';
      const kick = h('div.s5-qk', { text: 'Soru' });
      const qtxt = h('div.s5-qt', { text: q.q });
      const wrap = h('div.opt-list.s5-opts', { role: 'group', 'aria-label': 'Seçenekler' });
      if (list.length === 4) wrap.style.gridTemplateColumns = 'repeat(4, minmax(0, 1fr))'; // telefonda tek sıra
      const fb = h('div.s5-fb', { hidden: true, 'aria-live': 'polite' });
      el.append(kick, qtxt, wrap, fb);
      const next = () => { const nb = h('button.btn.success.pulse.s5-next', { text: 'Gösterimler arasında geçiş yap\u00a0→' }); nb.addEventListener('click', () => T.App.go(6)); return nb; };
      // dar ekranda gerekçe / dönüt kaydırılan kartın altında kalmasın
      const down = (x) => requestAnimationFrame(() => { [fb.closest('.sym-panel'), fb.closest('.rep-col')].forEach((sp) => { if (sp && sp.scrollHeight > sp.clientHeight + 1) sp.scrollTop = sp.scrollHeight; }); this._reveal(x); });
      const markDone = (b, ask) => {
        this.locked = false;
        b.classList.add('right');
        wrap.querySelectorAll('.opt').forEach((x) => { x.disabled = true; x.classList.remove('wrong'); });
        el.classList.add('done');
        if (this.netEl) this.netEl.hidden = false;
        kick.textContent = '✓ Doğru bağlantı · ' + T.speciesLabel(q.ans);
        fb.hidden = true;
        const finish = () => { qtxt.textContent = 'Aynı tepkimeyi üç farklı yolla gösterebiliyorsun.'; el.appendChild(next()); down(el); };
        if (!ask) { finish(); return; }
        // yanıt üç gösterimde de işaretlenir, ardından gerekçe sorulur
        if (ansT) this.select(ansT, true);
        const W = whyOf(r), why = h('div.s5-why', { role: 'group', 'aria-label': 'Gerekçe seçenekleri' });
        qtxt.textContent = W.q;
        T.shuffleSeed(W.o, r.no + 7).forEach((o) => {
          const wb = h('button.opt', { text: o[0] });
          wb.addEventListener('click', () => {
            why.querySelectorAll('.opt').forEach((x) => x.classList.remove('wrong'));
            yaz(kayit().ger, o[0], !o[1]);
            if (o[1]) {
              void wb.offsetWidth;
              wb.classList.add('wrong');
              T.Audio.error();
              fb.hidden = false;
              fb.innerHTML = '<b class="x">✗ Tekrar düşün.</b> ' + o[1];
              down(fb);
              return;
            }
            T.Audio.success();
            why.remove();
            fb.hidden = true;
            el.insertBefore(h('div.s5-ok', { text: '✓ ' + o[0] }), fb);
            finish();
            T.App.complete(5);
            T.App.task({ target: el, step: [2, 2], text: 'Doğru bağlantı!', hint: 'Gözle gördüğün değişimi taneciklerle ve formüllerle ilişkilendirdin. <b>Gösterimler arasında geçiş yap</b> düğmesiyle devam et.' });
          });
          why.appendChild(wb);
        });
        el.insertBefore(why, fb);
        // yatay telefonda blok karttan uzun: sorunun başı görünsün
        const bas = () => requestAnimationFrame(() => { const sp = el.closest('.sym-panel'); if (sp && el.offsetHeight > sp.clientHeight) sp.scrollTop += el.getBoundingClientRect().top - sp.getBoundingClientRect().top - 24; });
        T.App.task({ target: el, step: [2, 2], text: 'Yanıtının nedenini seç', hint: 'Gözlem tek başına hangi madde olduğunu söylemez; denklemden ve tanecik modelinden de yararlan.' });
        down(el); bas();
      };
      const ipucu = (d) => { const k = kayit(); if (!k.ok && k.ipucu < d) { k.ipucu = d; S.save(); } };
      list.forEach((s) => {
        const b = h('button.opt', { title: T.SPECIES[s].name }, h('b', { text: T.speciesLabel(s) }));
        b.addEventListener('click', () => {
          wrap.querySelectorAll('.opt').forEach((x) => x.classList.remove('wrong'));
          yaz(kayit(), s, s === q.ans);
          if (s === q.ans) {
            T.Audio.success();
            markDone(b, true);
          } else {
            void b.offsetWidth; // sallanma her yanlışta yeniden oynasın
            b.classList.add('wrong');
            T.Audio.error();
            this.wrongs++;
            ipucu(1);
            if (this.locked) { this.locked = false; this.infoEl.innerHTML = '<div class="s5-info1">Vurgular açıldı: terimlere, kaba ve taneciklere dokunabilirsin</div>'; }
            fb.hidden = false;
            fb.innerHTML = `<b class="x">${this.wrongs > 1 ? '✗ Yine olmadı.' : '✗ Tekrar düşün.'}</b> ${hint}`;
            if (this.wrongs > 1 && ansT) {
              const sb = h('button.s5-show', { type: 'button', text: '👁 Bana göster' });
              sb.addEventListener('click', () => { ipucu(2); this.showAnswer(ansT, q.ans); });
              fb.appendChild(sb);
            }
            // dar ekranda ipucu kaydırılan kartın altında kalmasın
            requestAnimationFrame(() => {
              // yalnızca kartın kendisi (ya da telefonda sütunu) kayar; dış kaplar yerinde kalır
              [fb.closest('.sym-panel'), fb.closest('.rep-col')].forEach((sp) => { if (sp && sp.scrollHeight > sp.clientHeight + 1) sp.scrollTop = sp.scrollHeight; });
              this._reveal(fb);
            });
            T.App.task({ target: el, step: [2, 2], text: phone() ? '✗ Tekrar düşün' : 'Gösterimleri birleştir', hint });
          }
        });
        wrap.appendChild(b);
      });
      if (S.data.done[5]) {
        const rb = Array.from(wrap.querySelectorAll('.opt')).find((x) => x.textContent === T.speciesLabel(q.ans));
        if (rb) markDone(rb);
        T.App.task({ target: el, step: [2, 2], text: 'Doğru bağlantı!', hint: '<b>Gösterimler arasında geçiş yap</b> düğmesiyle devam et.' });
      } else {
        T.App.task({ target: el, step: [2, 2], text: phone() ? '❓ Soruyu cevapla' : 'Gösterimleri birleştir',
          hint: 'Sembolik karttaki soruyu cevapla. Takılırsan ipucu kapta hangi bölgeye bakacağını söyler.' });
        // telefonda soru Sembolik sekmesinde: kullanıcı başka sekmedeyse oraya geç
        if (phone()) this.phoneTab('Sembolik');
        // telefon dikeyde kartlar alt alta kayar: soru çıkınca görünür alana gelsin
        requestAnimationFrame(() => this._reveal(el));
      }
      window.dispatchEvent(new Event('resize'));
    },

    /* "Bana göster": kap Sonra'ya geçer, cevabın bölgesi ve yalnızca cevap taneciği parlar; seçimi öğrenci yapar */
    showAnswer(t, ans) {
      this.sel = null;
      Object.keys(this.termEls).forEach((k) => this.termEls[k].classList.remove('sel'));
      this.setMacroState('after');
      this.macro.highlight(t.m || null);
      this.focusMicro((g) => g.userData.side === 'p' && g.userData.sid === ans);
      this.infoEl.innerHTML = `<div class="s5-info1">👁 Kapta işaretli:<b>${T.MACRO_TEXT[t.m] || t.m}</b><span class="sep">·</span>tanecik kartına bak</div>`;
      T.Audio.click();
      if (T.Mobile && T.Mobile.on) this.phoneTab('Tanecik');
    },

    /* Odak + ince halka: eşleşenler halkalı, diğerleri soluk; hiçbiri eşleşmezse hepsi normal */
    focusMicro(match) {
      this._mMatch = match;
      const on = this.microGroups.map((g) => !!match(g));
      const any = on.some(Boolean);
      this.microGroups.forEach((g, i) => {
        if (!!g.userData.hl !== on[i]) Mol.setHighlight(g, on[i]);
        Mol.setDim(g, any && !on[i]);
      });
    },

    phoneTab(name) {
      const b = Array.from(document.querySelectorAll('.m-tabs button')).find((x) => x.textContent.indexOf(name) >= 0);
      if (b && !b.classList.contains('on')) b.click();
    },

    leave() {
      if (T.Mobile && T.Mobile.closeTip) T.Mobile.closeTip();
      this.quizShown = false;
      this.locked = false;
      if (this.macro) { this.macro.dispose(); this.macro = null; }
      if (this.macroPanel) { V().removePanel(this.macroPanel); this.macroPanel = null; }
      if (this.microPanel) { V().removePanel(this.microPanel); this.microPanel = null; }
    }
  };

  T.microPair = microPair;
  T.eqTerms = eqTerms;
  T.renderEquation = renderEquation;
  Stage5.why5 = whyOf;
  T.Stage5 = Stage5;
})(window.TUY);
