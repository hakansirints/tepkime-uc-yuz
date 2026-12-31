/* İlerleme durumu — tarayıcıda (localStorage) saklanır; erişilemezse bellekte kalır. */
(function (T) {
  'use strict';
  const KEY = 'tuy-ilerleme-v1';

  // aşama adlarının tek kaynağı: menü, başlık, rehber, özet ve rapor buradan okur
  const STAGES = [
    { n: 1, key: 'gozlem', short: 'Gözlem' },
    { n: 2, key: 'modelle', short: 'Modelini oluştur' },
    { n: 3, key: 'atom', short: 'Atom ve iyon takibi' },
    { n: 4, key: 'test', short: 'Modeli sına' },
    { n: 5, key: 'uc', short: 'Üç gösterim' },
    { n: 6, key: 'temsil', short: 'Gösterimler arasında geçiş yap' },
    { n: 7, key: 'bozuk', short: 'Hatalı modeli geliştir' }
  ];

  function fresh() {
    return {
      reaction: null,         // seçilen ana tepkime
      stage: 1,               // şu anki aşama
      maxStage: 1,            // açılmış en yüksek aşama
      done: {},               // {1:true, ...}
      observation: '',        // öğrencinin gözlem metni
      tFirst: '', tLast: '',  // öğrencinin kaydettiği başlangıç ve son sıcaklık (°C)
      obsTries: 0,
      obsTeacher: false,      // sistem gözlemi tanıyamadı, öğretmen değerlendirecek
      model: { before: {}, after: {} }, // öğrencinin modeli
      hintsUsed: { before: 0, after: 0 },
      trackLog: [],
      testRuns: 0,
      modelOk: '', modelBad: '', // 4. aşamada en son doğrulanan / geçemeyen modelin imzası
      tasks6: {},
      justification: '',
      completedReactions: {},
      models: {}              // tepkime başına model geçmişi: { first, fail:[geçmeyen ölçütler], n, pass:kaçıncı sınamada geçti, last }
    };
  }

  const State = {
    STAGES,
    data: fresh(),
    load() {
      try {
        const raw = localStorage.getItem(KEY);
        if (raw) this.data = Object.assign(fresh(), JSON.parse(raw));
      } catch (e) { /* depolama yoksa bellekte devam */ }
      if (this.data.reaction && !T.REACTIONS[this.data.reaction]) this.data = fresh();
      return this.data;
    },
    save() {
      try { localStorage.setItem(KEY, JSON.stringify(this.data)); } catch (e) { /* yok say */ }
    },
    reset() {
      const keep = this.data.completedReactions, models = this.data.models;
      this.data = fresh();
      this.data.completedReactions = keep || {};
      this.data.models = models || {};
      this.save();
    },
    complete(n) {
      this.data.done[n] = true;
      this.data.maxStage = Math.max(this.data.maxStage, Math.min(7, n + 1));
      this.save();
    },
    /** 4. aşamadaki sınamayı model geçmişine yazar; ilk sınanan model hep saklanır */
    logModel(res) {
      const d = this.data, copy = () => JSON.parse(JSON.stringify({ before: d.model.before, after: d.model.after }));
      const m = d.models[d.reaction] || (d.models[d.reaction] = { first: copy(), fail: res.criteria.filter((c) => !c.pass).map((c) => c.key), n: 0, pass: 0 });
      m.n++;
      if (res.pass && !m.pass) m.pass = m.n;
      m.last = copy();
    },
    modelSig() {
      const side = (o) => Object.keys(o || {}).filter((k) => o[k] > 0).sort().map((k) => k + ':' + o[k]).join(',');
      const m = this.data.model || {};
      return side(m.before) + '|' + side(m.after);
    },
    /** Öğrenci modelinin durumu: 'draft' sınanmadı · 'ok' doğrulandı · 'bad' son sınamada geçmedi · 'changed' doğrulandıktan sonra değişti */
    modelState() {
      const d = this.data, r = this.reaction, sig = this.modelSig();
      if (d.modelOk && sig === d.modelOk) return 'ok';
      if (d.modelBad && sig === d.modelBad) return 'bad';
      if (!d.done[4]) return 'draft';
      // eski kayıtlarda imza yok: model ölçütleri sağlıyorsa doğrulanmış sayılır
      if (!d.modelOk && r && T.Eval.checkModel(d.model, { before: r.before, after: r.after }).pass) return 'ok';
      return 'changed';
    },
    get reaction() { return this.data.reaction ? T.REACTIONS[this.data.reaction] : null; }
  };

  T.State = State;
})(window.TUY);
