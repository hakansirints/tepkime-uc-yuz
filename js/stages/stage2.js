/* AŞAMA 2 — Modelini oluştur: tepkime öncesi ve sonrası tanecikleri öğrenci yerleştirir. */
(function (T) {
  'use strict';
  const U = T.U, h = U.h, S = T.State;

  const FOOT = {
    draft: 'Taslak modelin 4. aşamada sınanacak.', ok: 'Modelin 4. aşamada doğrulandı.',
    bad: 'Modelin ölçütleri geçmedi. Düzenleyip yeniden sına.', changed: 'Modelin değişti. 4. aşamada yeniden sına.'
  };
  /** Korunum kutusunun altındaki not: "korunuyor" ile "doğrulandı" karışmasın */
  T.modelNote = (first, again) => {
    const st = S.modelState(), x = {
      draft: ['📝 Taslak: henüz sınanmadı', 'Korunum, modelin doğru olduğunu tek başına göstermez. ' + first],
      changed: ['✎ Modelin değişti', 'Son hâli henüz doğrulanmadı. ' + again],
      bad: ['✗ Son sınamada ölçütleri geçmedi', 'Korunum, modelin doğru olduğunu tek başına göstermez. Modelini düzenle.'],
      ok: ['✓ Model doğrulandı', '4. aşamada beş ölçüt de sağlandı.']
    }[st];
    return `<div class="cnt-note ${st}"><b>${x[0]}</b><span>${x[1]}</span></div>`;
  };

  const Stage2 = {
    enter(body) {
      const r = S.reaction;
      const d = S.data;
      d.model = d.model || { before: {}, after: {} };
      this.builder = new T.Builder(body, {
        reaction: r,
        pool: shuffle(r.pool, r.no),
        model: d.model,
        showCounter: true,
        modelNote: () => T.modelNote('4. aşamada sınanacak.', '4. aşamada yeniden sına.'),
        twoCard: true,
        onChange: () => { S.save(); this.updateFooter(); this.noteTips(); },
        onPlayed: () => this.updateFooter()
      });
      // gözlem hatırlatması
      this.statusTxt = h('span.st-txt');
      this.status = h('span.grow', null, this.statusTxt);
      this.note = modelNote(r, 2);
      // önceden kurulmuş model için balon çıkmasın: var olan tanecikler görülmüş sayılır
      this._tipSeen = new Set(); this.noteTips(true);
      this.nextBtn = h('button.btn.primary', { text: 'Modeli kaydet, takibe geç\u00a0→' });
      this.nextBtn.addEventListener('click', () => {
        T.App.complete(2);
        T.App.go(3);
      });
      const reset = h('button.btn.ghost.ws-reset', { type: 'button', title: 'Modeli temizle', 'aria-label': 'Modeli temizle' }, h('span', { 'aria-hidden': 'true', text: '↺' }), h('span.bl', { text: 'Modeli temizle' }));
      reset.addEventListener('click', () => {
        d.model.before = {}; d.model.after = {};
        S.save();
        this.builder.refresh();
        this.updateFooter();
      });
      body.appendChild(h('div.ws-footer', null, this.status, reset, this.nextBtn));
      this.updateFooter();
    },
    updateFooter() {
      const m = S.data.model;
      const nb = Object.keys(m.before).length, na = Object.keys(m.after).length;
      this.nextBtn.disabled = !(nb && na);
      this.statusTxt.textContent = nb && na ? FOOT[S.modelState()] : '';
      const R = this.builder.regEl;
      if (!nb) T.App.task({ step: [1, 3], target: R.before, text: 'Tepkime öncesindeki tanecikleri yerleştir',
        hint: 'Havuzdan kartları <b><span class="sn r-before">1</span>Tepkime öncesi</b> bölümüne ekle. Karıştırmadan önce kaplarda hangi tanecikler vardı?' });
      else if (!na) T.App.task({ step: [2, 3], target: R.after, text: 'Tepkime sonrasındaki tanecikleri yerleştir',
        hint: 'Havuzun üstünden <b><span class="sn r-after">2</span>Sonrası</b> seçeneğini seç, oluşan ve ortamda kalan tanecikleri ekle.' });
      else if (!this.builder.played) T.App.task({ step: [3, 3], target: R.before, text: 'Modelini canlandır, sonra kaydet',
        hint: '<b><span class="sn r-before">1</span>Tepkime öncesi</b> kartındaki <b>▶ Canlandır</b> ile atomların yeniden düzenlenmesini izle.' });
      else T.App.task({ step: [3, 3], kind: 'ok', kicker: 'Görev tamamlandı', text: 'Modelin canlandırıldı.',
        hint: 'Hazırsan sağ alttaki <b>Modeli kaydet</b> düğmesine bas. Modelini değiştirmek istersen havuzu kullanmaya devam edebilirsin.' });
    },
    /** Bağlamsal not balonları: ilgili kart modele ilk kez girince notu bir kez gösterir */
    noteTips(silent) {
      const r = S.reaction, m = S.data.model, SP = T.SPECIES;
      const h2oMade = r.after && r.after.H2O && !(r.before && r.before.H2O);
      const found = [];
      ['before', 'after'].forEach((k) => Object.keys(m[k] || {}).forEach((sid) => {
        const s = SP[sid]; if (!s) return;
        if (sid === 'H+') found.push(['H+', k, NOTE.hplus]);
        else if (sid === 'H2O' && h2oMade) found.push(['H2O', k, NOTE.water(true)]);
        else if (s.kind === 'crystal') found.push(['k:' + sid, k, crystalShort(sid)]);
        else if (s.gas && k === 'after') found.push(['g:' + sid, k, gasShort(sid)]);
      }));
      const fresh = found.filter((x) => !this._tipSeen.has(x[0]));
      fresh.forEach((x) => this._tipSeen.add(x[0]));
      if (silent) return;
      // telefonda satırda ⓘ düğmesi yok: ilk kart eklenince tüm notlar bir kez açılır (sonra "?" menüsünden)
      const nb = Object.keys(m.before || {}).length + Object.keys(m.after || {}).length;
      if (nb && document.documentElement.classList.contains('phone-l') && !mnSeen() && T.notes) { T.notes.open(); return; }
      if (!fresh.length) return;
      const x = fresh[fresh.length - 1];
      showTip(this.builder && this.builder.regEl ? this.builder.regEl[x[1]] : null, x[2]);
    },
    leave() { hideTip(); if (T.notes) T.notes.off(); if (this.builder) { this.builder.destroy(); this.builder = null; } }
  };

  /* Model notları. Öğretmenin cümleleri (H⁺, Su, Ölçek, Canlandırma) aynen korunur;
     kristal, gaz ve varsayım maddeleri tepkimenin kendi taneciğiyle kısa yazılır. */
  const NOTE = {
    hplus: '<b>H⁺:</b> Sulu çözeltide H⁺, su molekülleriyle etkileşen hidrojen iyonunu temsil eden kısaltılmış gösterimdir; serbest hidrojen atomu değildir.',
    water: (made) => '<b>Su:</b> Çözücü su tanecikleri sadeleştirme amacıyla gösterilmemiştir.' + (made ? ' Gösterilen su, tepkimede oluşan suyu temsil eder.' : ''),
    scale: '<b>Ölçek:</b> Simge boyutları ölçekli değildir; sayılar denklemdeki en küçük tam sayı oranını temsil eder. Bu oranın tam katı da doğrudur.',
    color: '<b>Renk:</b> Simge renkleri tanecik türünü ayırt etmek içindir; maddenin gerçek rengini göstermez.',
    anim: '<b>Canlandırma:</b> Bu canlandırma, atomların korunmasını açıklayan olası bir modeldir; tepkimenin gerçek basamaklarını birebir göstermez.'
  };
  function crystalShort(id) {
    const s = T.SPECIES[id], cnt = {};
    s.comps.forEach(([sid]) => { cnt[sid] = (cnt[sid] || 0) + 1; });
    return `<b>${s.f} kartı:</b> Parlak iyonlar bir ${s.f} birimidir (${Object.keys(cnt).map((sid) => cnt[sid] + ' ' + T.SPECIES[sid].f).join(', ')}); soluk iyonlar sayılmaz.`;
  }
  function mnSeen() { try { return localStorage.getItem('tuy-mn-acildi') === '1'; } catch (e) { return true; } }
  function gasShort(id) { return `<b>${T.SPECIES[id].f}:</b> Kabın üstüne çıkar; bu yüzden sulu çözeltiden ayrı gösterilir.${id === 'CO2' ? ' Gerçekte bir kısmı çözeltide çözünmüş kalabilir.' : ''}`; }

  /** Balon: notu ilgili bölümün üstünde bir kez gösterir */
  let tipEl = null, tipTimer = 0;
  function hideTip() {
    clearTimeout(tipTimer);
    if (tipEl) { tipEl.remove(); tipEl = null; document.removeEventListener('pointerdown', tipOut, true); }
  }
  function tipOut(e) { if (tipEl && !tipEl.contains(e.target) && !(e.target.closest && e.target.closest('.pcard'))) hideTip(); }
  function showTip(anchor, html) {
    hideTip();
    const kick = (html.match(/<b>(.*?):?<\/b>/) || [])[1] || '';
    tipEl = h('div.mn-tip', { role: 'status', 'aria-live': 'polite', html:
      `<div class="mt-k"><span aria-hidden="true">ⓘ</span> Model notu · ${kick.replace(/:$/, '')}</div><div class="mt-x">${html}</div><div class="mt-a"><span>Tüm notlar: ⓘ Model hakkında</span><button type="button" class="mt-ok">Tamam</button></div>` });
    document.body.appendChild(tipEl);
    tipEl.querySelector('.mt-ok').addEventListener('click', hideTip);
    let r = anchor && anchor.getBoundingClientRect();
    if (!r || !r.width) { const w = U.$('#ws-body'); r = w ? w.getBoundingClientRect() : { left: 12, top: 80, width: 300 }; }
    const W = Math.min(300, window.innerWidth - 24);
    tipEl.style.width = W + 'px';
    tipEl.style.left = U.clamp(r.left + 14, 12, window.innerWidth - W - 12) + 'px';
    tipEl.style.top = U.clamp(r.top + 52, 8, Math.max(8, window.innerHeight - tipEl.offsetHeight - 8)) + 'px';
    tipEl.style.setProperty('--ax', U.clamp(r.left + 34 - parseFloat(tipEl.style.left), 16, W - 30) + 'px');
    setTimeout(() => document.addEventListener('pointerdown', tipOut, true), 0);
    tipTimer = setTimeout(hideTip, 8000);
  }

  /** "Model hakkında": başlıkta rozetli düğme (telefonda "?" menüsünden açılır).
      n: aşama. 2. aşamada bütün notlar; 3–7. aşamalarda ortak açıklama (Su, Ölçek, Canlandırma), 3–5'te tepkimenin kendi notu da:
      gaz ve kristal notları 6. aşamanın sorularında cevabı ele verir. */
  function modelNote(r, n) {
    const has = (sid) => !!((r.before && r.before[sid]) || (r.after && r.after[sid]) || (r.pool || []).includes(sid));
    const h2oMade = r.after && r.after.H2O && !(r.before && r.before.H2O);
    const gases = Object.keys(r.after || {}).filter((s) => T.SPECIES[s].gas);
    let li = [];
    if (has('H+')) li.push(NOTE.hplus);
    li.push(NOTE.water(h2oMade));
    li.push(NOTE.scale);
    li.push(NOTE.color);
    li.push(NOTE.anim);
    const cr = Object.keys(r.after || {}).concat(Object.keys(r.before || {}), r.pool || []).filter((id) => T.SPECIES[id] && T.SPECIES[id].kind === 'crystal');
    if (cr.length) li.push(crystalShort(cr.find((x) => T.SPECIES[x].precip) || cr[0]));
    if (r.assume) li.push('<b>Varsayım:</b> ' + r.assume.split(/(?<=\.)\s+/)[0]);
    (r.modelNotes || []).forEach((x) => li.push(x));
    if (gases.length) li.push(gasShort(gases[0]).replace(/^<b>[^<]*<\/b>/, '<b>' + gases.map((g) => T.SPECIES[g].f).join(', ') + ':</b>'));
    if (n > 2) {
      // 6–7. aşamada başka tepkimeler çalışılır: su oluşup oluşmadığını söylemeyen cümle
      li = [n > 5 ? NOTE.water(false) + ' Modelde su gösteriliyorsa bu, tepkimede oluşan suyu temsil eder.' : NOTE.water(h2oMade), NOTE.scale, NOTE.color];
      if (n !== 5) li.push(NOTE.anim); // 5. aşamada canlandırma yok
      if (n < 5 && gases.includes('CO2')) li.push(gasShort('CO2')); // 5. aşamada gösterilmez: ilk soruda gazı ele verir
      if (n < 6 && r.modelNotes) li.push(r.modelNotes[0]); // tepkimenin kendi notu (yan olay, iki olay, çökelek)
    }
    // kompakt liste: solda etiket, sağda tek açıklama (tanecikle ilgili etiketler mavi, model varsayımları gri)
    const rows = li.map((x) => {
      const m = x.match(/^<b>(.*?):?<\/b>\s*([\s\S]*)$/), k = m ? m[1].replace(/:$/, '') : '', tx = m ? m[2] : x;
      const gen = /^(Ölçek|Renk|Canlandırma|Varsayım|Su)$/.test(k);
      return `<div class="mn-r"><dt class="${gen ? 'g' : 'p'}"><span>${k || 'ⓘ'}</span></dt><dd>${tx}</dd></div>`;
    }).join('');
    const pop = h('div.mn-pop.mn-v2', { role: 'note', 'aria-label': 'Model hakkında', hidden: true,
      html: `<div class="mn-hd"><b><span aria-hidden="true">ⓘ</span> Model hakkında</b><small>${li.length} not · modelin sadeleştirmeleri</small></div><dl class="mn-rows">${rows}</dl><div class="mn-ft"><span>Yeniden açmak için: aşama adının yanındaki <b>?</b></span><button type="button" class="btn primary sm mn-ok">Tamam</button></div>` });
    const seen = n > 2 || mnSeen();
    const d = h('details.model-note.mn-head' + (seen ? '' : '.mn-new'), null, h('summary', { title: 'Model hakkında', 'aria-label': 'Model hakkında, ' + li.length + ' not',
      html: '<span class="mn-i" aria-hidden="true">ⓘ</span><span class="mn-l"> Model hakkında</span>' }));
    const place = () => {
      const s = d.querySelector('summary').getBoundingClientRect(), W = Math.min(580, window.innerWidth - 16);
      pop.style.width = W + 'px';
      if (!s.width) { // düğme gizli (telefon): ortada, üst çubuğun altında açılır
        pop.style.left = Math.round((window.innerWidth - W) / 2) + 'px';
        pop.style.top = '72px'; pop.style.bottom = '';
        pop.style.maxHeight = Math.max(160, window.innerHeight - 96) + 'px';
        return;
      }
      pop.style.left = U.clamp(s.right - W, 8, window.innerWidth - W - 8) + 'px';
      if (s.top < window.innerHeight / 2) { // üstteki düğme: liste altına açılır
        pop.style.top = (s.bottom + 8) + 'px'; pop.style.bottom = '';
        pop.style.maxHeight = Math.max(120, window.innerHeight - s.bottom - 16) + 'px';
      } else {
        pop.style.top = ''; pop.style.bottom = (window.innerHeight - s.top + 8) + 'px';
        pop.style.maxHeight = Math.max(120, s.top - 16) + 'px';
      }
    };
    // yerleşim: telefonda madde adları satırında (dikeyde kart tepesi, yatayda alt şeritteki kopyası), diğer her yerde başlıkta
    const host = () => {
      const vis = (e) => e && e.getClientRects().length && getComputedStyle(e).display !== 'none';
      const cands = [U.$('#ws-body .ws-rx-foot'), U.$('#ws-card > #ws-rx')];
      for (const x of cands) if (vis(x)) return [x, x.querySelector('.rx-lab')];
      const hr = U.$('#ws-head .ws-head-right'); return [hr, U.$('#ws-reaction')];
    };
    // başlık dar kalırsa önce "Laboratuvar" yalnız simge, sonra bu düğme yalnız ⓘ olur;
    // 6. aşamada (görev düğmeleri de orada) yine sığmazsa "Aşama 6/7 — …" gizlenir, satır kırılmaz
    const fit = () => {
      const hd = U.$('#ws-head');
      d.classList.remove('mn-ico'); hd.classList.remove('mn-dar', 'lab-ico');
      const wraps = () => {
        // özet ekranında başlık altta ikinci satırdır: orada yalnız sağdaki düğmelere bakılır
        const k = [...hd.querySelectorAll((hd.classList.contains('show-title') ? '' : '#ws-kicker, ') + '.ws-head-right > *')].map((e) => e.getBoundingClientRect()).filter((q) => q.width);
        return k.length > 1 && Math.max(...k.map((q) => q.top)) > Math.min(...k.map((q) => q.bottom)) - 4;
      };
      if (wraps()) hd.classList.add('lab-ico');
      if (wraps()) d.classList.add('mn-ico');
      if (n === 6 && wraps()) hd.classList.add('mn-dar');
    };
    const put = () => {
      const [p, before] = host(); if (!p) return;
      if (before === d) return;
      if (d.parentNode === p && (before ? d.nextSibling === before : !d.nextSibling)) return;
      p.insertBefore(d, before || null);
      d.classList.toggle('mn-rx', p.id === 'ws-rx' || p.classList.contains('ws-rx-foot'));
    };
    document.body.appendChild(pop);
    pop.querySelector('.mn-ok').addEventListener('click', () => { d.open = false; });
    d.addEventListener('toggle', () => {
      pop.hidden = !d.open;
      if (d.open) { place(); d.classList.remove('mn-new'); if (n === 2) try { localStorage.setItem('tuy-mn-acildi', '1'); } catch (e) { /* yok */ } }
    });
    const close = (e) => { if (d.open && !d.contains(e.target) && !pop.contains(e.target)) d.open = false; };
    const esc = (e) => { if (e.key === 'Escape' && d.open) d.open = false; }, rs = () => { put(); fit(); if (d.open) place(); };
    document.addEventListener('pointerdown', close); document.addEventListener('keydown', esc); window.addEventListener('resize', rs);
    // telefonda madde satırı yeniden yazılınca / yatayda alt şeride taşınınca düğme yeniden yerleşir
    const mo = new MutationObserver(() => { put(); fit(); });
    const ws = U.$('#ws-card'); if (ws) mo.observe(ws, { childList: true, subtree: true });
    setTimeout(() => { put(); fit(); }, 0);
    if (T.notes) T.notes.off();
    T.notes = { open: () => { hideTip(); d.open = true; }, off: () => { T.notes = null; U.$('#ws-head').classList.remove('mn-dar', 'lab-ico'); mo.disconnect(); pop.remove(); d.remove(); document.removeEventListener('pointerdown', close); document.removeEventListener('keydown', esc); window.removeEventListener('resize', rs); } };
    return d;
  }
  T.mountNotes = modelNote;
  function shuffle(arr, seed) {
    const a = arr.slice();
    const r = U.rng(seed * 977 + 13);
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  function escapeHtml(s) { return s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
  T.shuffleSeed = shuffle;
  T.escapeHtml = escapeHtml;
  T.Stage2 = Stage2;
})(window.TUY);
