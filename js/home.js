/* Anasayfa (D3 · Gösterge): üç yüz üç bant, 7 aşama yarım dairenin dilimleri.
   Açılışta laboratuvarın üstünde görünür; laboratuvar arkada yüklenmeye devam eder.
   Deney ve formül göstermez: sembolik gösterimi öğrenci kendisi keşfeder.
   K3 · Karşılama kartı göstergeye gömülü: aşama noktasına dokununca balon (telefonda alt sayfa),
   lejanttaki yüze dokununca yüzün sorusu, alt başlıkta "tek büyük fikir". */
(function (T) {
  'use strict';
  const F = {
    M: { ad: 'Makroskobik', c: '#ff9f0a', q: 'Ne görüyorum?', i: '👁', s: 'Gaz, çökelti, ısı, renk' },
    T: { ad: 'Tanecik', c: '#af52de', q: 'Neden oluyor?', i: '⚛', s: 'Atom, iyon, molekül' },
    S: { ad: 'Sembolik', c: '#0a84ff', q: 'Nasıl yazarım?', i: '✎', s: 'Formül ve denklem' }
  };
  // aşamada kullanılan yüzler: formüller 5. aşamada açılır
  const FACES = { 1: 'M', 2: 'MT', 3: 'T', 4: 'MT', 5: 'MTS', 6: 'MTS', 7: 'MTS' };
  const NAMES = { 1: 'Gözlem', 2: 'Modelle', 3: 'Atom takibi', 4: 'Test et', 5: 'Üç gösterim', 6: 'Temsil değiştir', 7: 'Bozuk model' };
  // 7 aşama, 4 durak (karşılama kartındaki yol haritası)
  const STOP = { 1: '1 · Keşfet', 2: '2 · Modelle', 3: '2 · Modelle', 4: '2 · Modelle', 5: '3 · Bağla', 6: '3 · Bağla', 7: '4 · Eleştir' };
  const DO = {
    1: 'Deneyi yap, gördüğün değişimi kendi cümlenle yaz.',
    2: 'Tepkimeden önceki ve sonraki tanecikleri kur.',
    3: 'Bir atomu seç, tepkime boyunca nereye gittiğini izle.',
    4: 'Modelini dört ölçüte göre çalıştır ve sına.',
    5: 'Gözlemi, modeli ve sembolleri birbirine bağla.',
    6: 'Verilen iki gösterimden eksik üçüncüsünü üret.',
    7: 'Arkadaşının hatalı modelini bul, onar ve gerekçelendir.'
  };
  const CYCLE = [['🤔', 'Düşün', 'Önce kendi tahminini yap.'], ['🧪', 'Dene', 'Modeli kur, deneyi çalıştır.'], ['✍️', 'Açıkla', 'Gördüğünü kendi cümlenle yaz.']];
  const NS = 'http://www.w3.org/2000/svg';
  const CX = 500, CY = 520, RS = { M: 420, T: 350, S: 280 }, SW = 56, RN = 490;
  const VB_WIDE = '-170 -30 1340 566', VB_NARROW = '-4 6 1008 530';

  const pol = (r, deg) => { const a = deg * Math.PI / 180; return [CX + r * Math.sin(a), CY - r * Math.cos(a)]; };
  const arc = (r, a0, a1) => { const [x0, y0] = pol(r, a0), [x1, y1] = pol(r, a1); return `M${x0.toFixed(1)} ${y0.toFixed(1)} A${r} ${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${x1.toFixed(1)} ${y1.toFixed(1)}`; };
  const seg = (i) => [-90 + i * 180 / 7, -90 + (i + 1) * 180 / 7];
  const ringArcs = (x, y, r, f) => {
    const ks = [...f], n = ks.length;
    if (n === 1) return `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${F[ks[0]].c}" stroke-width="6"/>`;
    return ks.map((k, j) => {
      const a0 = j * 360 / n, a1 = (j + 1) * 360 / n, p = (a) => { const t = a * Math.PI / 180; return [x + r * Math.sin(t), y - r * Math.cos(t)]; };
      const [x0, y0] = p(a0), [x1, y1] = p(a1);
      return `<path d="M${x0.toFixed(1)} ${y0.toFixed(1)} A${r} ${r} 0 0 1 ${x1.toFixed(1)} ${y1.toFixed(1)}" fill="none" stroke="${F[k].c}" stroke-width="6"/>`;
    }).join('');
  };

  const Home = {
    el: null,
    open: false,
    _after: [],

    data() { return (T.State && T.State.data) || {}; },

    build() {
      const d = this.data(), done = d.done || {};
      const cur = d.reaction ? (d.stage || 1) : 0;
      let g = '';
      // bantlar: her aşama dilimi, o aşama o yüzü kullanıyorsa dolu
      for (const k of 'MTS') {
        for (let i = 0; i < 7; i++) {
          const [a0, a1] = seg(i), on = FACES[i + 1].includes(k);
          g += `<path class="hm-band${on ? ' on' : ''}" d="${arc(RS[k], a0 + 1.3, a1 - 1.3)}" stroke="${F[k].c}" stroke-width="${SW}" fill="none"/>`;
        }
      }
      // aşama noktaları ve adları (dokunulabilir)
      for (let i = 0; i < 7; i++) {
        const n = i + 1, m = (seg(i)[0] + seg(i)[1]) / 2, [x, y] = pol(RN, m);
        const isCur = n === cur, isDone = !!done[n];
        g += `<g class="hm-st${isCur ? ' cur' : ''}${isDone ? ' done' : ''}" data-n="${n}" role="button" tabindex="0" aria-label="${n}. aşama: ${NAMES[n]}">`;
        g += `<circle class="hm-hit" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="46"/>`;
        if (isCur) g += `<circle class="hm-pulse" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="36"/>`;
        g += `<circle class="hm-dot" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="27"/>${ringArcs(x, y, 27, FACES[n])}`;
        g += `<text class="hm-num" x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="middle" dominant-baseline="central">${isDone && !isCur ? '✓' : n}</text>`;
        const t = m * Math.PI / 180, s = Math.sin(t), lr = RN + 50 + 10 * Math.abs(s);
        const [lx, ly] = pol(lr, m);
        const anchor = s < -.25 ? 'end' : s > .25 ? 'start' : 'middle';
        g += `<text class="hm-lb" x="${lx.toFixed(1)}" y="${(ly + (anchor === 'middle' ? -6 : 0)).toFixed(1)}" text-anchor="${anchor}" dominant-baseline="central">${NAMES[n]}</text></g>`;
      }
      // düğmenin yerleşeceği iç açıklık (görünmez)
      g += `<rect class="hm-hole" x="${CX - 225}" y="${CY - 190}" width="450" height="190" fill="none"/>`;

      const go = cur
        ? `<span aria-hidden="true">▶</span><span>Devam et · Aşama ${cur}</span>`
        : `<span aria-hidden="true">🧪</span><span>Laboratuvara gir</span>`;
      const list = [1, 2, 3, 4, 5, 6, 7].map((n) => `<li class="${n === cur ? 'cur' : done[n] ? 'done' : ''}"><button type="button" data-n="${n}"><i style="--r:${this.ringCss(FACES[n])}"><b>${done[n] && n !== cur ? '✓' : n}</b></i>${NAMES[n]}</button></li>`).join('');
      const note = cur ? 'Kayıt gerekmez · ilerlemen bu cihazda saklanır' : '👆 Bir aşamaya dokun, ne yapacağını gör';

      const el = document.createElement('section');
      el.id = 'home';
      el.setAttribute('aria-label', 'Anasayfa');
      el.innerHTML = `
        <div class="hm-nav">
          <span class="hm-logo"><i aria-hidden="true"></i>Tepkimenin Üç Yüzü</span>
          <span class="hm-sp"></span>
          <button class="hm-ib" id="hm-theme" type="button" title="Tema" aria-label="Temayı değiştir">◐</button>
        </div>
        <div class="hm-head">
          <h1>Tepkimenin <span class="hm-grad">Üç Yüzü</span></h1>
          <p class="hm-sub"><span aria-hidden="true">⚖️</span> Atomlar yok olmaz, yoktan var olmaz; yalnızca <b>yeniden düzenlenir</b>.</p>
          <div class="hm-lg">${[...'MTS'].map((k) => `<button type="button" data-f="${k}" aria-label="${F[k].ad}: ${F[k].q}"><i style="background:${F[k].c}"></i>${F[k].ad}<em aria-hidden="true">ⓘ</em></button>`).join('')}</div>
        </div>
        <div class="hm-gauge">
          <svg viewBox="${VB_WIDE}" preserveAspectRatio="xMidYMax meet" role="group" aria-label="Yedi aşama ve her aşamada kullanılan gösterimler">${g}</svg>
        </div>
        <ol class="hm-list" aria-label="Aşamalar">${list}</ol>
        <div class="hm-cta">
          <button class="btn primary hm-go" id="hm-go" type="button">${go}</button>
          <small class="${cur ? '' : 'hm-hint'}">${note}</small>
        </div>`;
      return el;
    },

    ringCss(f) {
      const cs = [...f].map((k) => F[k].c), n = cs.length;
      return n === 1 ? cs[0] : 'conic-gradient(' + cs.map((c, i) => `${c} ${(i * 100 / n).toFixed(1)}% ${((i + 1) * 100 / n).toFixed(1)}%`).join(',') + ')';
    },

    /** Düğmeyi göstergenin iç açıklığına yerleştir; açıklık dar ise altta bırak */
    place() {
      if (!this.el) return;
      const svg = this.el.querySelector('svg'), box = this.el.querySelector('.hm-gauge');
      const narrow = box.clientWidth < 700;
      svg.setAttribute('viewBox', narrow ? VB_NARROW : VB_WIDE);
      this.el.classList.toggle('hm-narrow', narrow);
      const hole = this.el.querySelector('.hm-hole').getBoundingClientRect();
      const cta = this.el.querySelector('.hm-cta');
      const fits = hole.width >= 250 && hole.height >= 104;
      this.el.classList.toggle('hm-inside', fits);
      if (fits) {
        const r = this.el.getBoundingClientRect();
        cta.style.left = (hole.left + hole.width / 2 - r.left) + 'px';
        cta.style.top = (hole.top + hole.height * .62 - r.top) + 'px';
      } else { cta.style.left = ''; cta.style.top = ''; }
      if (this._pop && this._pop.anchor) this.posPop();
    },

    /* ---------- balonlar ---------- */
    /** Aşama balonunun içeriği: durak, ne yapılır, açık yüzler, Düşün/Dene/Açıkla, eylem */
    stageHtml(n) {
      const d = this.data(), cur = d.reaction ? (d.stage || 1) : 0, max = d.maxStage || 1;
      const chips = [...'MTS'].map((k) => `<span class="hm-chip${FACES[n].includes(k) ? '' : ' off'}" style="--c:${F[k].c}">${F[k].i} ${F[k].ad}</span>`).join('');
      const cyc = CYCLE.map((c) => `<li><b><span aria-hidden="true">${c[0]}</span> ${c[1]}</b><small>${c[2]}</small></li>`).join('');
      let act;
      if (!d.reaction) act = n === 1 ? '<button class="btn primary" type="button" data-act="1">🧪 Laboratuvara gir</button>' : '<p class="hm-lock">🔒 Önce 1. aşamada bir tepkime seç ve gözlemini yaz.</p>';
      else if (n === cur) act = `<button class="btn primary" type="button" data-act="${n}">▶ Devam et</button>`;
      else if (n <= max) act = `<button class="btn primary" type="button" data-act="${n}">▶ Bu aşamaya git</button>`;
      else act = '<p class="hm-lock">🔒 Önceki aşamaları bitirince açılır.</p>';
      return `<div class="hm-pk"><span>Durak ${STOP[n]}</span><button class="hm-x" type="button" aria-label="Kapat">✕</button></div>
        <h3>${n} · ${NAMES[n]}${d.done && d.done[n] ? ' <em class="hm-ok">✓</em>' : ''}</h3>
        <p>${DO[n]}</p>
        <div class="hm-chips">${chips}</div>
        <ol class="hm-cyc">${cyc}</ol>
        ${act}`;
    },
    faceHtml(k) {
      return `<div class="hm-pk"><span style="color:${F[k].c}">${F[k].q}</span><button class="hm-x" type="button" aria-label="Kapat">✕</button></div>
        <h3>${F[k].i} ${F[k].ad}</h3><p>${F[k].s}</p>`;
    },

    openPop(html, anchor, kind) {
      this.closePop(true);
      // dar ya da alçak ekranda (telefon yatay) aşama balonu alt sayfa olur: balon noktayı örtmesin
      const sheet = kind === 'stage' && (this.el.classList.contains('hm-narrow') || innerHeight < 560);
      const pop = document.createElement('div');
      pop.className = 'hm-pop ' + (sheet ? 'hm-sheet' : 'hm-bal') + (kind === 'face' ? ' hm-small' : '');
      pop.setAttribute('role', 'dialog');
      pop.innerHTML = html;
      if (sheet) {
        const dim = document.createElement('div');
        dim.className = 'hm-dim';
        dim.addEventListener('click', () => this.closePop());
        this.el.appendChild(dim);
        this._dim = dim;
      }
      this.el.appendChild(pop);
      this._pop = { el: pop, anchor: sheet ? null : anchor };
      pop.querySelector('.hm-x').addEventListener('click', () => this.closePop());
      pop.querySelectorAll('[data-act]').forEach((b) => b.addEventListener('click', () => this.goStage(+b.dataset.act)));
      if (!sheet) this.posPop();
      const f = pop.querySelector('[data-act]') || pop.querySelector('.hm-x');
      if (f) f.focus({ preventScroll: true });
    },
    /** Balonu dokunulan öğenin altına (yer yoksa üstüne) yerleştir, ekrana sığdır */
    posPop() {
      const p = this._pop; if (!p || !p.anchor || !this.el) return;
      const a = p.anchor.getBoundingClientRect(), r = this.el.getBoundingClientRect(), el = p.el;
      const w = el.offsetWidth, hgt = el.offsetHeight, ax = a.left + a.width / 2 - r.left;
      let left = Math.max(10, Math.min(r.width - w - 10, ax - w / 2));
      let top = a.bottom - r.top + 12, up = false;
      if (top + hgt > r.height - 10 && a.top - r.top - 12 - hgt > 10) { top = a.top - r.top - 12 - hgt; up = true; }
      top = Math.max(10, Math.min(r.height - hgt - 10, top));
      el.style.left = left + 'px'; el.style.top = top + 'px';
      el.style.setProperty('--ax', Math.max(18, Math.min(w - 18, ax - left)) + 'px');
      el.classList.toggle('up', up);
    },
    closePop(quiet) {
      if (this._dim) { this._dim.remove(); this._dim = null; }
      const p = this._pop; if (!p) return;
      this._pop = null;
      p.el.remove();
      if (!quiet && p.anchor && p.anchor.focus) p.anchor.focus({ preventScroll: true });
      if (this.el) this.el.querySelectorAll('.hm-st.sel, .hm-lg .sel').forEach((x) => x.classList.remove('sel'));
    },
    goStage(n) {
      const d = this.data();
      this.hide();
      if (!T.App) return;
      const cur = d.reaction ? (d.stage || 1) : 1;
      if (n !== cur) T.App.go(n);
    },

    show() {
      if (this.open) return;
      const old = document.getElementById('home');
      if (old) old.remove();
      this.el = this.build();
      document.body.appendChild(this.el);
      document.documentElement.classList.add('home-on');
      this.open = true;
      this.el.querySelector('#hm-go').addEventListener('click', () => this.hide());
      this.el.querySelector('#hm-theme').addEventListener('click', () => { const b = document.getElementById('btn-theme'); if (b) b.click(); });
      const openStage = (n, anchor) => {
        this.el.querySelectorAll('.hm-st').forEach((x) => x.classList.toggle('sel', +x.dataset.n === n));
        this.openPop(this.stageHtml(n), anchor, 'stage');
      };
      this.el.querySelectorAll('.hm-st').forEach((g) => {
        const open = () => openStage(+g.dataset.n, g.querySelector('.hm-dot'));
        g.addEventListener('click', open);
        g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
      });
      this.el.querySelectorAll('.hm-list button').forEach((b) => b.addEventListener('click', () => openStage(+b.dataset.n, b)));
      this.el.querySelectorAll('.hm-lg button').forEach((b) => b.addEventListener('click', () => {
        const same = b.classList.contains('sel');
        this.closePop(true);
        if (same) return;
        b.classList.add('sel');
        this.openPop(this.faceHtml(b.dataset.f), b, 'face');
      }));
      // balon dışına dokununca kapan
      this.el.addEventListener('pointerdown', (e) => {
        if (!this._pop || this._pop.el.contains(e.target) || e.target.closest('.hm-st, .hm-list button, .hm-lg button')) return;
        this.closePop(true);
      });
      this._key = (e) => { if (e.key === 'Escape' && this._pop) { e.stopPropagation(); this.closePop(); } };
      document.addEventListener('keydown', this._key, true);
      this._ro = new ResizeObserver(() => this.place());
      this._ro.observe(this.el);
      requestAnimationFrame(() => this.place());
    },

    hide() {
      if (!this.open) return;
      this.open = false;
      this.closePop(true);
      document.documentElement.classList.remove('home-on');
      if (this._ro) this._ro.disconnect();
      if (this._key) document.removeEventListener('keydown', this._key, true);
      const el = this.el;
      el.classList.add('out');
      setTimeout(() => el.remove(), 380);
      this.el = null;
      if (T.Audio) { try { T.Audio.init(); T.Audio.resume(); } catch (e) { /* yok */ } }
      const fns = this._after.splice(0);
      fns.forEach((fn) => setTimeout(fn, 420));
    },

    /** Anasayfa kapanınca çalıştır (açık değilse hemen) */
    after(fn) { if (this.open) this._after.push(fn); else fn(); }
  };

  T.Home = Home;
})(window.TUY = window.TUY || {});
