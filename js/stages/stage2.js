/* AŞAMA 2 — Modelini oluştur: tepkime öncesi ve sonrası tanecikleri öğrenci yerleştirir. */
(function (T) {
  'use strict';
  const U = T.U, h = U.h, S = T.State;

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
        twoCard: true,
        onChange: () => { S.save(); this.updateFooter(); },
        onPlayed: () => this.updateFooter()
      });
      // gözlem hatırlatması
      this.statusTxt = h('span.st-txt');
      this.status = h('span.grow', null, modelNote(r), this.statusTxt);
      this.nextBtn = h('button.btn.primary', { text: 'Modeli kaydet, atom takibine geç →' });
      this.nextBtn.addEventListener('click', () => {
        T.App.complete(2);
        T.App.go(3);
      });
      const reset = h('button.btn.ghost', { text: '↺ Modeli temizle' });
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
      this.statusTxt.textContent = nb && na ? 'Modelin 4. aşamada sınanacak.' : '';
      const R = this.builder.regEl;
      if (!nb) T.App.task({ step: [1, 3], target: R.before, text: 'Tepkime öncesindeki tanecikleri yerleştir',
        hint: 'Havuzdan kartları <b><span class="sn r-before">1</span>Tepkime öncesi</b> bölümüne ekle. Karıştırmadan önce kaplarda hangi tanecikler vardı?' });
      else if (!na) T.App.task({ step: [2, 3], target: R.after, text: 'Tepkime sonrasındaki tanecikleri yerleştir',
        hint: 'Havuzun üstünden <b><span class="sn r-after">2</span>Sonrasına</b> seçeneğini seç, oluşan ve ortamda kalan tanecikleri ekle.' });
      else if (!this.builder.played) T.App.task({ step: [3, 3], target: R.before, text: 'Modelini canlandır, sonra kaydet',
        hint: '<b><span class="sn r-before">1</span>Tepkime öncesi</b> kartındaki <b>▶ Canlandır</b> ile atomların yeniden düzenlenmesini izle.' });
      else T.App.task({ step: [3, 3], kind: 'ok', kicker: 'Görev tamamlandı', text: 'Modelin canlandırıldı.',
        hint: 'Hazırsan sağ alttaki <b>Modeli kaydet</b> düğmesine bas. Modelini değiştirmek istersen havuzu kullanmaya devam edebilirsin.' });
    },
    leave() { if (this._noteOff) { this._noteOff(); this._noteOff = null; } if (this.builder) { this.builder.destroy(); this.builder = null; } }
  };

  /** "Model hakkında" notu: gösterimin sınırları (H⁺, çözücü su, ölçek, gaz bölgesi) */
  function modelNote(r) {
    const has = (sid) => !!((r.before && r.before[sid]) || (r.after && r.after[sid]) || (r.pool || []).includes(sid));
    const gasAfter = Object.keys(r.after || {}).some((s) => T.SPECIES[s].gas);
    const li = [];
    if (has('H+')) li.push('<b>H⁺:</b> Sulu çözeltide H⁺, su molekülleriyle etkileşen hidrojen iyonunu temsil eden kısaltılmış gösterimdir; serbest hidrojen atomu değildir. Ayrıntılı gösterimde H₃O⁺ (hidronyum) yazılır; bu görevde yalnızca H⁺ kullanılır.');
    li.push('<b>Su:</b> Çözücü su molekülleri sadeleştirme amacıyla gösterilmemiştir.' + (r.after && r.after.H2O && !(r.before && r.before.H2O) ? ' Modeldeki H₂O, tepkimede oluşan sudur.' : ''));
    li.push('<b>Ölçek:</b> Her simge, denklemdeki oransal bir taneciği ya da formül birimini temsil eder; gerçek miktar ve boyut ölçekli değildir.');
    li.push('<b>Canlandırma:</b> Bu canlandırma, atomların korunmasını açıklayan olası bir modeldir; tepkimenin gerçek basamaklarını birebir göstermez.');
    const cn = T.crystalNote(r); if (cn) li.push(cn);
    if (r.assume) li.push('<b>Varsayım:</b> ' + r.assume);
    (r.modelNotes || []).forEach((x) => li.push(x));
    if (gasAfter) li.push('<b>Gaz:</b> Oluşan gaz kabın üstüne çıkar; bu yüzden <b>Tepkime sonrası</b> kartında sulu çözeltiden ayrı gösterilir.');
    const pop = h('div.mn-pop', { role: 'note', hidden: true, html: '<ul>' + li.map((x) => '<li>' + x + '</li>').join('') + '</ul>' });
    const d = h('details.model-note', null, h('summary', { title: 'Model hakkında', 'aria-label': 'Model hakkında', html: '<span class="mn-i" aria-hidden="true">ⓘ</span><span class="mn-l"> Model hakkında</span>' }));
    // kesilmemesi için konum sabit (alt satır taşmayı gizleyebilir): özet düğmesinin üstüne yerleşir
    const place = () => {
      const s = d.querySelector('summary').getBoundingClientRect(), W = Math.min(520, window.innerWidth - 16);
      pop.style.width = W + 'px';
      pop.style.left = U.clamp(s.left, 8, window.innerWidth - W - 8) + 'px';
      pop.style.bottom = (window.innerHeight - s.top + 8) + 'px';
      pop.style.maxHeight = Math.max(120, s.top - 16) + 'px'; // dar ekranda (yatay telefon) kutunun içinde kaydırılır
    };
    // 3B tuvali (#model-canvas) çalışma alanının üstünde: kutu gövdeye taşınır ki tanecikler üstüne çizilmesin
    document.body.appendChild(pop);
    d.addEventListener('toggle', () => { pop.hidden = !d.open; if (d.open) place(); });
    const close = (e) => { if (d.open && !d.contains(e.target) && !pop.contains(e.target)) d.open = false; };
    const esc = (e) => { if (e.key === 'Escape' && d.open) d.open = false; }, rs = () => { if (d.open) place(); };
    document.addEventListener('pointerdown', close); document.addEventListener('keydown', esc); window.addEventListener('resize', rs);
    Stage2._noteOff = () => { pop.remove(); document.removeEventListener('pointerdown', close); document.removeEventListener('keydown', esc); window.removeEventListener('resize', rs); };
    return d;
  }  function shuffle(arr, seed) {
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
