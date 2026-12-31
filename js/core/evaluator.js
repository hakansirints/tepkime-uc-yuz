/* Değerlendirme: gözlem metni, model testi ve atom eşleme.
   Dönütler doğru cevabı söylemez; öğrenciyi kanıta, saymaya ve karşılaştırmaya yönlendirir. */
(function (T) {
  'use strict';
  const U = T.U;

  /* ----------------------------------------------------------
     1) GÖZLEM DEĞERLENDİRME
     ---------------------------------------------------------- */
  /* Türkçe harfsiz yazım ("sicaklik dustu") Türkçe harfli yazımla aynı sayılır: metin de anahtar sözcükler de sadeleştirilir. */
  const FOLD = { ı: 'i', ş: 's', ğ: 'g', ü: 'u', ö: 'o', ç: 'c', â: 'a', î: 'i', û: 'u' };
  const fold = (s) => s.replace(/[ışğüöçâîû]/g, (c) => FOLD[c]);
  const F = (re) => new RegExp(fold(re.source), re.flags);
  /* tek harflik yazım hatası ("sıcaklı", "sıcalık", "kabarck") yalnızca uzun anahtar sözcüklerde düzeltilir */
  const STEMS = ['sicaklik', 'sicaklig', 'termometre', 'kabarcik', 'baloncuk', 'cokelek', 'cokelti', 'bulanik', 'derece'];
  /* sıcaklık eylemlerinin sık yazım hataları: yalnız bu yazılışlar düzeltilir ("attı", "kustu" gibi başka sözcükler etkilenmez) */
  const EYLEM = { arrti: 'artti', atrti: 'artti', artit: 'artti', azladi: 'azaldi', azldi: 'azaldi', azaldii: 'azaldi', azadli: 'azaldi', dutsu: 'dustu', duustu: 'dustu', yukseldii: 'yukseldi', yuskeldi: 'yukseldi', yukesldi: 'yukseldi', yuseldi: 'yukseldi' };
  function osa(a, b) {
    const d = [];
    for (let i = 0; i <= a.length; i++) { d[i] = [i]; }
    for (let j = 0; j <= b.length; j++) d[0][j] = j;
    for (let i = 1; i <= a.length; i++) {
      for (let j = 1; j <= b.length; j++) {
        d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      }
    }
    return d[a.length][b.length];
  }
  function fixTok(t) {
    if (t.length < 6 || STEMS.some((s) => t.startsWith(s))) return t;
    for (const s of STEMS) {
      for (const L of [s.length, s.length - 1, s.length + 1]) {
        if (L <= t.length && osa(t.slice(0, L), s) <= 1) return s + t.slice(L);
      }
    }
    return t;
  }
  /** karşılaştırmaya hazır metin: küçük harf, Türkçe harfsiz, uzun sözcüklerde tek harflik hata düzeltilmiş */
  const norm = (text) => fold(U.normTR(text)).replace(/[a-z]+/g, (w) => (Object.prototype.hasOwnProperty.call(EYLEM, w) ? EYLEM[w] : w)).split(' ').map(fixTok).join(' ');

  const KW = {
    GAS: ['kabarcık', 'kabarcik', 'baloncuk', 'balon', 'gaz', 'köpük', 'köpür', 'fokur', 'fıkır', 'fışırda', 'fışır', 'hava kabarc'],
    FOAM: ['köpük', 'köpür'],
    PRECIP: ['çökelti', 'çöktü', 'çökel', 'çöker', 'çökme', 'tortu', 'dibe', 'dipte', 'bulanık', 'bulanıklaş', 'bulandı', 'topak', 'katı oluş', 'katı madde oluş', 'katı oluş', 'jel', 'pelte', 'süt gibi', 'sütümsü'],
    WARM: ['ısın', 'ısıt', 'sıcaklık art', 'sıcaklığı art', 'sıcaklık yüksel', 'sıcaklığı yüksel', 'sıcaklık çık', 'ısı açığa', 'ısı çık', 'ısı ver', 'sıcak oldu', 'sıcaklaştı', 'derece art', 'derece yüksel', 'termometre yüksel', 'termometre art', 'ekzoterm'],
    COOL: ['soğu', 'sıcaklık düş', 'sıcaklığı düş', 'sıcaklık azal', 'sıcaklığı azal', 'serinle', 'derece düş', 'derece azal', 'endoterm'],
    SMOKE: ['duman', 'sis', 'buhar', 'bulut', 'beyaz dum'],
    COLOR: ['sarı', 'beyaz', 'mavi', 'turkuaz', 'yeşil', 'renk', 'krem', 'kahve', 'turuncu', 'süt'],
    SOLID_SHRINK: ['küçül', 'eridi', 'eriy', 'çözün', 'azald', 'kayboldu', 'yok oldu', 'aşın', 'ufal'],
    CLEAR: ['berrak', 'renksiz', 'saydam']
  };
  Object.keys(KW).forEach((g) => { KW[g] = KW[g].map(fold); });
  /** 3 harflik kısa anahtarlar (gaz, sis, jel, süt) yalnızca sözcük başında: "ısısı" → "isisi" sis değildir */
  const has = (cl, k) => (k.length > 3 ? cl.includes(k) : cl.split(/\s+/).some((t) => t.startsWith(k)));
  const NEG_RE = F(/(m[ıi]yor|mad[ıi]|med[ıi]|mam[ıi]ş|memiş|maz|mez|mıyordu|miyordu)$/);
  const NEG_WORDS = ['yok', 'değil', 'hiç', 'olmadı', 'görmedim', 'görülmedi', 'gözlenmedi', 'gözlemlenmedi'].map(fold);

  /* "çökelek ve kabarcık oluşmadı": aynı eyleme bağlı iki ad bölünmez, olumsuzluk ikisine de geçer */
  const AD = '(?:kabarci[kg]|baloncu[kg]|gaz|kopu[kg]|cokele[kg]|cokelti|tortu|kati|duman|sis)', IKI_AD = new RegExp('(^|[\\s.,;])(' + AD + '[a-z]*(?: (?:olusumu|cikisi))?) ve (?=(?:[a-z]+ )?' + AD + ')', 'g');
  function clauses(text) {
    return norm(text)
      .replace(IKI_AD, '$1$2 veya ')
      .replace(/(\d)[.,](\d)/g, '$1·$2') // ondalık virgül cümleciği bölmesin
      .replace(/ (?=sicakli[kg]|termometre)/g, ' ; ') // noktalamasız yazımda "…oluştu sıcaklık değişmedi": sıcaklık ayrı cümlecik
      .split(/[.,;!?\n]+|\s(?:ama|fakat|ancak|ve|ile|sonra|daha sonra)\s/)
      .map((s) => s.trim()).filter(Boolean);
  }
  function clauseNegated(cl) {
    const toks = cl.split(/\s+/);
    if (isNeg(toks)) return true;
    // olumsuz fiil eki (sonraki kelime veya kendisi)
    return toks.some((t) => NEG_RE.test(t) && t.length > 4 && !/^(az|kaz|yaz|maz)/.test(t));
  }
  /** Termometreden okunan sayılar: "sıcaklık 22'den 29,5 °C'ye çıktı" → 'up'.
      Yalnızca sıcaklıkla ilgili bir sözcük varsa; ilk ve son sayı karşılaştırılır (en az 1 °C fark). */
  function tempTrend(text) {
    const n = norm(text);
    if (!/sicakli|derece|°|termometre|santigrat/.test(n)) return null;
    const nums = (n.match(/\d+(?:[.,]\d+)?/g) || []).map((x) => parseFloat(x.replace(',', '.'))).filter((x) => x > -50 && x < 150);
    if (nums.length < 2) return null;
    const d = nums[nums.length - 1] - nums[0];
    return d >= 1 ? 'up' : d <= -1 ? 'down' : null;
  }
  /** Gruptaki kavram metinde OLUMLU geçiyor mu? 'pos' | 'neg' | null */
  function mention(text, group) {
    if (group === 'WARM' || group === 'COOL') {
      const tt = tempTrend(text);
      if ((tt === 'up' && group === 'WARM') || (tt === 'down' && group === 'COOL')) return 'pos';
    }
    const keys = KW[group];
    let res = null;
    for (const cl of clauses(text)) {
      if (keys.some((k) => has(cl, k))) {
        if (clauseNegated(cl)) { if (!res) res = 'neg'; } else return 'pos';
      }
    }
    return res;
  }

  /** "Kapta gördüğün" eksikse: önce nereye bakacağı, yeniden denerse daha açık bir ipucu */
  const GUIDE = {
    gas: ['Sıvının içine yakından bak. Hareket eden, yukarı doğru yükselen bir şey var mı?',
      'İpucu: Sıvının içinde yükselip yüzeyde patlayan küçük yuvarlak yapılara ne ad verirsin?'],
    precipitate: ['Sıvı hâlâ berrak mı? Kabın dibinde zamanla ne birikiyor?',
      'İpucu: Karışınca sıvıda beliren ve yavaşça dibe inen yapı katı mı, sıvı mı, gaz mı?'],
    heat: ['Kaptaki sıvının görünüşünü de yaz.', 'İpucu: Sıvı karışmadan önce nasıl görünüyordu? Şimdi farklı mı, aynı mı?'],
    smoke: ['Kabın ağzına dikkat et. Orada ne oluşuyor?', 'İpucu: Kabın ağzından yükselen beyaz yapıya ne ad verirsin?']
  };
  function wrongFeedback(wrongGroup, type) {
    if (wrongGroup === 'PRECIP') {
      if (type === 'gas') return 'Kabın içinde görülen değişimi tekrar incele. Katı birikimi mi var, yoksa sıvı içinde kabarcıklar mı oluşuyor?';
      if (type === 'heat') return 'Sıvıyı tekrar incele: bulanıklaşma ya da dibe çöken bir katı var mı? Gözünle göremediğin bir değişimi termometre gösteriyor olabilir.';
      return 'Kabın dibine tekrar bak. Katı bir madde birikiyor mu, yoksa değişim başka bir yerde mi oluyor?';
    }
    if (wrongGroup === 'GAS') {
      if (type === 'precipitate') return 'Sıvının içinde yükselen kabarcıklar var mı, tekrar bak. Karışınca sıvıda beliren yapı yukarı mı çıkıyor, yoksa yavaşça aşağı mı iniyor?';
      if (type === 'heat') return 'Sıvının içine dikkatle bak; gerçekten kabarcık çıkıyor mu? Değişimi gözünle değil, bir ölçüm aracıyla görebilirsin.';
      return 'Kabarcıklar sıvının içinden mi yükseliyor, yoksa gördüğün beyaz yapı kabın üstünde mi oluşuyor? Tekrar incele.';
    }
    if (wrongGroup === 'SMOKE') {
      return 'Kabın üstünde gerçekten bir duman ya da sis var mı? Değişimi sıvının içinde ara.';
    }
    return 'Gözlemini tekrar incele.';
  }

  /* ---------- gözlem ölçütleri ----------
     Üç ölçüt ayrı izlenir: kapta görülen · sıcaklığın yönü · sayısal veri (kaydedilen iki sıcaklık). */
  const T0 = 22;
  const NEG_IN = F(/(ma|me)(d[ıi]|m[ıi]ş|z|yacak|yecek)|m[ıiuü]yor/);
  const YOK = /^yok(tu|tur|mus)|^(kabarcik|baloncuk|gaz|kopuk|cokelek|cokelti|duman)siz/; // "kabarcık yoktu", "kabarcıksızdı"
  const isNeg = (toks) => toks.some((t) => NEG_WORDS.includes(t) || YOK.test(t) || (t.length > 4 && NEG_IN.test(t)));
  const TEMP_NOUN = F(/^(sıcaklı[kğ]|derece|termometre|santigrat|ısı$|ısısı|ısıs|ısıy|°)/);
  // "artık" (zaman) ve "düşün" (akıl) yön sözcüğü değildir
  const V_UP = F(/^(art(?!ık)|yüksel|çık|çıkı|fazlala|açığa|ver[di])/), V_DOWN = F(/^(düş(?!ün)|azal|in(di|iyor|miş|er|iş)|geril|alçal|eksil)/);
  const V_SAME = F(/^(aynı|sabit)/), V_CHG = F(/^(değiş|fark)/);
  const SELF_UP = F(/^(ısın|sıcakla[şn]|ılı[dkmyşn]|sıcaktı)/), SELF_DOWN = F(/^(soğu|serin)/);
  const OTHER = ['GAS', 'PRECIP', 'SMOKE', 'COLOR'].reduce((a, g) => a.concat(KW[g]), []).filter((w) => !w.includes(' ') && w !== 'sis');
  const UNSURE = F(/bilmiyorum|bilemedim|anlamadım|emin değil|bakmadım/);

  /** Sıcaklık için yazılan yön(ler): up · down · same · changed (yönü belirtilmemiş). Yalnızca sıcaklıkla ilgili sözcüğe bağlı eylem sayılır:
      "kabarcıklar arttı" sıcaklık değildir. Yön sözcüğü yoksa ilk ve son sayı karşılaştırılır. */
  function tempDirs(text) {
    const out = new Set(), neg = new Set();
    let carry = false, nums = [], sign = null;
    for (const cl of clauses(text)) {
      if (UNSURE.test(cl)) { carry = false; continue; }
      const toks = cl.split(/\s+/).map((t) => t.replace(/^["“(]+|["”)]+$/g, ''));
      const at = toks.findIndex((t) => TEMP_NOUN.test(t) || /°/.test(t));
      // araya kabarcık, duman gibi başka bir şeyin adı girerse eylem ona aittir
      const isOther = (t) => OTHER.some((w) => has(t, w));
      const yon = (t) => (V_SAME.test(t) ? 'same' : V_CHG.test(t) ? 'changed' : V_UP.test(t) ? 'up' : V_DOWN.test(t) ? 'down' : null);
      const find = (from, to) => {
        let hit = false;
        for (let n = from; n < to; n++) {
          if (isOther(toks[n])) return hit;
          const t = toks[n], v = yon(t);
          if (!v) continue;
          // "azalmadı arttı": çekimli eylemin olumsuzluğu kendi içindedir, sonraki eyleme bakılmaz
          const rest = /([dt][iu]|yor|mis|mus)$/.test(t) && toks[n + 1] && yon(toks[n + 1]) ? [t] : toks.slice(n, n + 3);
          if (!isNeg(rest)) { out.add(v); return true; }
          if (v === 'changed') out.add('same'); else if (v !== 'same') neg.add(v);
          hit = true;
        }
        return hit;
      };
      toks.forEach((t, n) => { const v = SELF_UP.test(t) ? 'up' : SELF_DOWN.test(t) ? 'down' : null; if (v) (isNeg(toks.slice(n, n + 2)) ? neg : out).add(v); });
      if ((at >= 0 || carry) && /(^|\s)ne \S+ ne /.test(cl)) { out.add('same'); carry = 'sonra'; continue; }
      if (at >= 0 || carry) { const m = cl.match(/(?:^|\s)([-+−])\s?\d/); if (m) sign = m[1] === '+' ? 'up' : 'down'; }
      if (at >= 0) {
        nums = nums.concat((cl.match(/\d+(?:·\d+)?/g) || []).map((x) => parseFloat(x.replace('·', '.'))).filter((x) => x < 120));
        const found = find(at, toks.length) || (at > 0 && !(at > 1 && isOther(toks[at - 2])) && find(at - 1, at));
        // "sıcaklık ve kabarcıklar azaldı": eylem sonraki cümlecikte
        carry = !found && at === toks.length - 1 ? 'ortak' : 'sonra';
      } else if (carry) {
        // "sıcaklık önce sabitti, sonra arttı" · "sıcaklık ve …": araya başka bir şeyin adı girmediyse sürer
        const last = toks.reduce((m, t, n) => (isOther(t) ? n : m), -1);
        if (last >= 0 && carry === 'sonra') carry = false;
        else { nums = nums.concat((cl.match(/\d+(?:·\d+)?/g) || []).map((x) => parseFloat(x.replace('·', '.'))).filter((x) => x < 120)); find(last + 1, toks.length); carry = 'sonra'; }
      }
    }
    if (!out.has('up') && !out.has('down') && nums.length > 1) {
      const d = nums[nums.length - 1] - nums[0];
      out.add(d > 0.05 ? 'up' : d < -0.05 ? 'down' : 'same');
    }
    if (!out.has('up') && !out.has('down') && !out.has('same')) {
      // "-2,4 derece değişti" · "termometre 19,6 gösterdi" (tek okuma başlangıçla karşılaştırılır; 15'ten küçük sayı farktır, okuma değil)
      if (sign) { out.delete('changed'); out.add(sign); }
      else if (nums.length === 1 && nums[0] >= 15) { const d = nums[0] - T0; out.delete('changed'); out.add(d > 0.05 ? 'up' : d < -0.05 ? 'down' : 'same'); }
    }
    if (!out.size && neg.size) out.add('same');
    if (out.has('up') || out.has('down')) { out.delete('changed'); out.delete('same'); }
    if (out.has('same')) out.delete('changed');
    return out;
  }
  const diff = (r) => Math.round(((r.obs.temp == null ? T0 : r.obs.temp) - T0) * 10) / 10;
  const expected = (r) => { const d = diff(r); return d > 0.05 ? 'up' : d < -0.05 ? 'down' : 'same'; };
  /** "19,6 °C’den 22,0 °C’ye düştü": -den ve -e ekli sayıların yönü (up · down · ''). Eklere bakılır: "19,6 °C’ye düştü, önce 22,0 idi" doğrudur */
  const UNIT = "\\s*(?:°\\s*c?|derece|santigrat(?: derece)?)?\\s*['’`´]?\\s*", NOLET = '(?![a-zçğıöşü])';
  const FROM_N = new RegExp('(\\d+(?:[.,]\\d+)?)' + UNIT + '(?:den|dan|ten|tan)' + NOLET), TO_N = new RegExp('(\\d+(?:[.,]\\d+)?)' + UNIT + '(?:ye|ya|e|a)' + NOLET);
  function numberDir(text) {
    const t = text.toLocaleLowerCase('tr-TR'), a = t.match(FROM_N), b = t.match(TO_N);
    if (!a || !b) return '';
    const d = parseFloat(b[1].replace(',', '.')) - parseFloat(a[1].replace(',', '.'));
    return d > 0.05 ? 'up' : d < -0.05 ? 'down' : '';
  }
  /** 'o' tamam · 'w' eksik · 'x' yanlış */
  function tempState(text, r) {
    const s = tempDirs(text), want = expected(r), small = Math.abs(diff(r)) <= 0.5;
    if (!s.size) return { st: 'w', said: null };
    if (s.size > 1) return { st: 'x', said: 'both' };
    const said = [...s][0];
    const nd = said === 'same' ? '' : numberDir(text);
    if (said === want && nd && nd !== said) return { st: 'x', said: said + '#' };
    if (said === want || (said === 'same' && small)) return { st: 'o', said };
    if (said === 'changed' && want !== 'same') return { st: 'w', said };
    return { st: 'x', said };
  }

  /* kaynama: "kaynar gibi" benzetmesi sayılmaz, "kaynamadı" da */
  function saysBoil(text) {
    return clauses(text).some((cl) => { const t = cl.split(/\s+/), n = t.findIndex((x) => /^kayn(a|iyor)/.test(x) && !/^kaynak/.test(x)); return n >= 0 && !isNeg(t.slice(n, n + 3)) && !t.slice(n + 1, n + 3).includes('gibi'); });
  }
  /* gazın adı yalnızca gaz çıkışıyla birlikte söylenirse: "sodyum hidrojen karbonat" bir gaz adı değildir */
  const GASES = { CO2: /karbon ?dioksit|(^|\s)co2/, O2: /oksijen|(^|\s)o2(\s|$)/, H2: /hidrojen|(^|\s)h2(\s|$)/, CL2: /klor( gaz|un|$)/, NH3: /amonyak/, N2: /azot/, CO: /karbon ?monoksit/, HE: /helyum/ };
  const GAS_CTX = F(/gaz|çık|kabarc|oluş|açığa/), NOT_GAS = F(/hidrojen (karbonat|peroksit|klorür)|karbon ?dioksit/g);
  function namedGas(text) {
    const set = new Set();
    for (const c0 of clauses(text)) {
      const cl = c0.replace(NOT_GAS, (m) => (m[0] === 'k' ? 'karbondioksit' : ' '));
      if (clauseNegated(cl) || isNeg(cl.split(/\s+/)) || !GAS_CTX.test(cl)) continue;
      Object.keys(GASES).forEach((g) => { if (GASES[g].test(cl)) set.add(g); });
    }
    return [...set];
  }
  const SEEN_GAS = ['kabarc', 'kabarcik', 'baloncuk', 'balon', 'köpük', 'köpür', 'fokur', 'fıkır', 'fışır'].map(fold);
  const INTERP = F(/tepkime|reaksiyon|yeni (bir )?madde|madde(ler)? oluş|kimyasal|nötr|iyon|bileşik|dönüştü|birleşti|ayrıştı/);
  const SOLID = F(/katı[^.,;!?]*?(oluş|meydana|birik|görül|çök)/), TEMP_WORD = F(/sıcaklı|derece|termometre|°/), CLEAR_SAID = F(/berrak|saydam|renksiz|aynı (kaldı|görün)/),
    NO_CHANGE = F(/değiş|fark|bir ?şey|olay|görünüş|renk|renği|rengi|kabarc|köpük|çök|duman|gaz|katı/);
  const solidSaid = (text) => clauses(text).some((c) => SOLID.test(c) && !isNeg(c.split(/\s+/)));
  /** görünüş değişmedi: sıcaklıktan söz etmeyen bir cümlecikte "değişmedi, aynı kaldı, berrak, bir şey görmedim" */
  const noVisualChange = (text) => clauses(text).some((c) => {
    if (TEMP_WORD.test(c)) return false;
    const neg = clauseNegated(c) || isNeg(c.split(/\s+/));
    return CLEAR_SAID.test(c) ? !neg : neg && NO_CHANGE.test(c);
  });

  /* çökeleğin rengi: yalnız AÇIKÇA başka bir renk yazılmışsa (renk yazmak zorunlu değildir). Çözeltiden söz eden cümlecik sayılmaz */
  const RENK = { sari: F(/(^|\s)(sap)?sarı/), beyaz: F(/beyaz/), mavi: F(/mavi/), turkuaz: F(/turkuaz/), yesil: F(/yeşil/), kirmizi: F(/kırmızı|kızıl/),
    siyah: F(/siyah|kapkara/), turuncu: F(/turuncu/), kahve: F(/kahve/), mor: F(/(^|\s)mor(\s|$|umsu|ums)/), pembe: F(/pembe/), gri: F(/(^|\s)(gri|grimsi)(\s|$)/) };
  const RENK_BASKA = F(/çözelti|sıvı|başlangıç|başta|önce|ışık|kâğıt|kağıt|dolab/);
  function wrongColor(text, r) {
    const ok = r.obs.precip && r.obs.precip.renk;
    if (!ok) return false;
    return clauses(text).some((c) => {
      if (RENK_BASKA.test(c) || clauseNegated(c) || isNeg(c.split(/\s+/)) || /(^|\s)degil/.test(c)) return false;
      const said = Object.keys(RENK).filter((k) => RENK[k].test(c));
      return said.length > 0 && !said.some((k) => ok.includes(k));
    });
  }

  /**
   * @returns {kind:'ok'|'warn'|'bad', title, text, see, temp, unsure}  see/temp: 'o' | 'w' | 'x' · unsure: sistem metni tanıyamadı
   */
  function evaluateObservation(text, reaction, tries) {
    const ev = reaction.evidence, type = reaction.obs.type, nt = norm(text);
    const tm = tempState(text, reaction), hint = (GUIDE[type] || GUIDE.gas)[tries >= 2 ? 1 : 0];
    const ASK = 'Sıcaklık arttı mı, azaldı mı, yoksa aynı mı kaldı?';
    const tail = tm.st === 'x' ? ' Grafikteki ilk ve son sıcaklığı da karşılaştır.' : tm.st === 'w' ? ' Termometreye de bak: ' + ASK.toLocaleLowerCase('tr-TR') : '';
    const res = (kind, title, txt, see, more) => Object.assign({ kind, title, text: txt, see, temp: tm.st, unsure: false }, more);

    // 1) Karıştırılan kavramlar
    if (saysBoil(text)) return res('bad', type === 'gas' ? 'Kaynama mı, gaz çıkışı mı?' : 'Kaynama mı?',
      (type === 'gas' ? 'Kabarcık görmek suyun kaynadığı anlamına gelmez. Termometredeki değere bak ve kapta gördüğünü yaz.' : 'Termometredeki değer suyun kaynaması için yeterli mi? Kapta gördüğünü yeniden yaz.') + (tm.st === 'o' ? '' : ' ' + ASK), 'x');
    const real = type === 'gas' ? (reaction.after && reaction.after.O2 ? 'O2' : 'CO2') : null, gases = real ? namedGas(text) : [];
    if (gases.some((g) => g !== real)) return res('bad', 'Gazın adını yeniden düşün', 'Gaz çıktığını fark ettin. Hangi gaz olduğu gözle anlaşılmaz; burada yalnızca gördüğünü yaz.' + tail, 'x');

    // 2) Kapta görülen
    const need = ev.need[0];
    const gasSeen = mention(text, 'GAS') === 'pos', bubbles = clauses(text).some((c) => SEEN_GAS.some((w) => c.includes(w)) && !clauseNegated(c) && !isNeg(c.split(/\s+/)));
    const seen = type === 'gas' ? gasSeen && (bubbles || !gases.length)
      : type === 'precipitate' ? mention(text, 'PRECIP') === 'pos' || solidSaid(text)
        : type === 'smoke' ? mention(text, 'SMOKE') === 'pos' : noVisualChange(text);
    if (!seen && ev.custom && type !== 'heat') {
      for (const c of ev.custom) if (c.keys.some((w) => nt.includes(norm(w)))) return res('bad', 'Tekrar incele', c.fb + tail, 'x');
    }
    for (const w of ev.wrong) {
      if ((mention(text, w) === 'pos' || (w === 'PRECIP' && solidSaid(text))) && !(w === 'GAS' && type === 'gas')) return res('bad', 'Tekrar incele', wrongFeedback(w, type) + tail, 'x');
    }
    if (!seen && type !== 'heat' && (need.split('|').some((x) => x !== 'WARM' && mention(text, x) === 'neg') || noVisualChange(text)))
      return res('bad', 'Tekrar incele', 'Gözleminde bir şeyin olmadığını yazdın. Deneyi yenileyip yeniden izle. ' + hint + tail, 'x');

    if (seen && type === 'precipitate' && wrongColor(text, reaction)) return res('bad', 'Rengi yeniden incele', 'Oluşan katıyı fark ettin. Yazdığın rengi kapta gördüğün katıyla karşılaştır.' + tail, 'x');

    // 3) Sıcaklığın yönü
    const see = seen ? 'o' : 'w';
    const saw = !seen ? '' : type === 'gas' ? (bubbles ? 'Kabarcıkları' : 'Gaz çıkışını') : type === 'precipitate' ? 'Oluşan katıyı' : type === 'smoke' ? 'Dumanı' : 'Sıvının görünüşünün değişmediğini';
    if (tm.st === 'x' && /#$/.test(tm.said)) return res('bad', 'Sıcaklığa yeniden bak', 'Yazdığın sayıların sırası sıcaklığın ' + (tm.said === 'up#' ? 'artmasıyla' : 'azalmasıyla') + ' uyuşmuyor. İlk ve son sıcaklığı deftere kaydettiğin değerlerle karşılaştır.' + (seen ? '' : ' Kapta ne gördüğünü de yaz.'), see);
    if (tm.st === 'x') {
      const t = { up: 'Sıcaklığın arttığını yazmışsın', down: 'Sıcaklığın azaldığını yazmışsın', same: 'Sıcaklığın aynı kaldığını yazmışsın', changed: 'Sıcaklığın değiştiğini yazmışsın', both: 'Sıcaklığın hem arttığını hem azaldığını yazmışsın' }[tm.said];
      return res('bad', 'Sıcaklığa yeniden bak', t + '; grafikteki ilk ve son değerleri karşılaştır.' + (seen ? '' : ' Kapta ne gördüğünü de yaz.'), see);
    }

    // 4) Tamam
    if (seen && tm.st === 'o') {
      const t = { up: 'sıcaklık artışını', down: 'sıcaklık düşüşünü', same: 'sıcaklığın değişmediğini' }[tm.said];
      const note = gases.length ? ' Gazın adı gözle görülmez; bunu sonraki aşamalarda modelden çıkaracaksın.' : '';
      // tepkimeye özel açıklama: gözlemle modeli birbirine bağlar (açılır satır)
      const why = `<details class="obs-why"><summary>🔍 ${reaction.why ? reaction.why.q : 'Bu gözlem ne anlatıyor?'}</summary>${reaction.okText}${reaction.why ? '<br>' + reaction.why.a : ''}${type === 'gas' ? '<br>Kabarcıklar, gazın hangi gaz olduğunu göstermez. Bunu model ve denklemle belirleyeceksin.' : ''}</details>`;
      const next = '<div class="obs-next"><b>Sırada:</b> Gözlemlerini tanecik modeliyle açıklarken oluşabilecek yeni maddeyi belirt.</div>';
      return res('ok', 'Doğru gözlem', saw + ' ve ' + t + ' belirledin. Başlangıç ve son sıcaklığı da kaydettin.' + note + next + why, 'o');
    }

    // 5) Eksik: fark ettiğini söyle, eksiği sor
    if (seen) return res('warn', 'Biraz eksik', saw + ' fark ettin. ' + (tm.said === 'changed' ? 'Sıcaklığın değiştiğini yazmışsın; arttı mı, azaldı mı?' : 'Termometredeki değişimi de belirt: ' + ASK.toLocaleLowerCase('tr-TR')), see);
    if (gases.length || (INTERP.test(nt) && !(type === 'precipitate' && mention(text, 'COLOR') === 'pos')))
      return res('warn', 'Bu bir yorum', gases.length ? 'Gazın adı gözle görülmez. Gaz çıktığını düşündüren ne gördün?' + tail : 'Yeni madde oluştuğunu düşündüren ne gördün? Kaptaki ve termometredeki değişimi yaz.', see);
    if (tm.st === 'o') return res('warn', 'Biraz eksik', 'Sıcaklıktaki durumu belirledin. Kapta ne gördüğünü de yaz. ' + hint, see);
    if (type !== 'heat' && mention(text, 'COLOR') === 'pos') return res('warn', 'Biraz eksik', 'Rengi fark ettin. ' + hint + tail, see);
    if (tm.said === 'changed') return res('warn', 'Biraz eksik', 'Sıcaklığın değiştiğini yazmışsın; arttı mı, azaldı mı? Kapta ne gördüğünü de yaz. ' + hint, see);
    return res('warn', 'Gözlemini anlayamadım', 'Gördüğünü başka sözcüklerle yeniden yaz: Kapta ne değişti? Termometre ne gösterdi?', see, { unsure: true });
  }
  /** yazarken: metinde kapta görülen bir şey ve sıcaklığın yönü ANLAŞILDI mı (doğru mu değil; cevabı ele vermez) */
  function recognize(text) {
    const any = ['GAS', 'PRECIP', 'SMOKE', 'COLOR', 'FOAM', 'SOLID_SHRINK', 'CLEAR'].some((g) => mention(text, g));
    return { see: any || solidSaid(text) || noVisualChange(text) || saysBoil(text) || namedGas(text).length > 0, temp: tempDirs(text).size > 0 };
  }
  /** sıcaklık yönünü söyleyen kısa cümle (deneme betiklerinin örnek cevabı) */
  const tempSentence = (r) => ({ up: 'Sıcaklık arttı.', down: 'Sıcaklık azaldı.', same: 'Sıcaklık değişmedi.' })[expected(r)];

  /* ----------------------------------------------------------
     2) MODEL TESTİ
     ---------------------------------------------------------- */
  const S = () => T.SPECIES;
  const elName = (el) => T.ELEMENTS[el].name.toLocaleLowerCase('tr-TR');

  function clean(ms) { const o = {}; for (const k in ms) if (ms[k] > 0) o[k] = ms[k]; return o; }
  function total(ms) { let n = 0; for (const k in ms) n += ms[k]; return n; }

  function scaleOf(student, ref) {
    // student = k * ref ?
    const keys = Object.keys(ref);
    if (!keys.length) return 0;
    const k = (student[keys[0]] || 0) / ref[keys[0]];
    if (!Number.isInteger(k) || k < 1) return 0;
    const all = new Set([...Object.keys(student), ...keys]);
    for (const id of all) if ((student[id] || 0) !== (ref[id] || 0) * k) return 0;
    return k;
  }

  /** Beş model ölçütü: tek yerde tanımlı; 4. aşama, 7. aşama ve dönütler aynı adları kullanır */
  const CRITERIA = [
    { key: 'types', short: 'Atom türleri', full: 'Atom türleri korunur.' },
    { key: 'counts', short: 'Her türün atom sayısı', full: 'Her türün toplam atom sayısı korunur.' },
    { key: 'charge', short: 'Toplam yük', full: 'Toplam elektriksel yük korunur.' },
    { key: 'rep', short: 'İyon ve iyon örgüsü gösterimi', full: 'Sulu iyonlar ayrı gösterilir; bu deneylerdeki iyonik katıları düzenli iyon örgüsüyle temsil ediyoruz.' },
    { key: 'species', short: 'Tanecik türleri ve sayıları', full: 'Oluşan tanecikler ve sayıları tepkimeye uygundur.' }
  ];

  /**
   * model: {before:{id:n}, after:{id:n}}, ref: {before, after}
   */
  function checkModel(model, ref, opts) {
    opts = opts || {};
    const b = clean(model.before), a = clean(model.after);
    const cb = T.countAtoms(b), ca = T.countAtoms(a);
    const els = T.EL_ORDER.filter((e) => cb[e] || ca[e]);
    const res = {
      pass: false, counts: { before: cb, after: ca, els },
      criteria: CRITERIA.map((c) => ({ key: c.key, label: c.full, pass: false })),
      fb: null, focusEl: null
    };
    const C = (k) => res.criteria.find((c) => c.key === k);

    if (!total(b) || !total(a)) {
      res.fb = { kind: 'warn', title: 'Model eksik', text: 'Modelin çalışabilmesi için hem “Tepkime öncesi” hem de “Tepkime sonrası” bölümlerinde tanecik olmalı.' };
      return res;
    }

    // 1) Atom türleri
    const missing = els.filter((e) => cb[e] && !ca[e]);
    const extra = els.filter((e) => ca[e] && !cb[e]);
    C('types').pass = !missing.length && !extra.length;
    // 2) Atom sayıları
    const mis = els.filter((e) => (cb[e] || 0) !== (ca[e] || 0));
    C('counts').pass = !mis.length;
    res.counts.mismatch = mis;
    // 3) Toplam yük
    const qb = T.totalCharge(b), qa = T.totalCharge(a);
    C('charge').pass = qb === qa;
    res.charge = { before: qb, after: qa };
    // 4) Temsil
    const all = Object.keys(b).concat(Object.keys(a));
    const solubleUsed = all.find((id) => S()[id].soluble);
    // sulu çözeltide HCl iyonlarına ayrılır; molekül yalnızca doğru modelde de varsa (gaz hâli: NH₃ + HCl dumanı) kabul edilir
    const hclUsed = all.find((id) => id === 'HCl') && !ref.before.HCl && !ref.after.HCl;
    const refPrecip = Object.keys(ref.after).find((id) => S()[id].precip);
    const precipMissing = refPrecip && !a[refPrecip] && !Object.keys(a).some((id) => S()[id].precip);
    const precipInBefore = Object.keys(b).find((id) => S()[id].precip && !ref.before[id]);
    // tepkime olmamış: sonrası öncesinin aynısı (yeni tanecik yok) ama gerçek tepkimede yeni tanecik oluşuyor
    const sameSides = (x, y) => Object.keys(x).length === Object.keys(y).length && Object.keys(x).every((id) => x[id] === y[id]);
    const noChange = sameSides(b, a) && !sameSides(ref.before, ref.after);
    C('rep').pass = !solubleUsed && !hclUsed && !precipMissing && !precipInBefore && !noChange;
    // geçmediyse neden: tepkime olmamış | katı baştan var | gösterim kuralı
    if (!C('rep').pass) res.repWhy = noChange ? 'same' : precipInBefore && !hclUsed && !solubleUsed && !precipMissing ? 'early' : 'rule';
    // 5) Türler ve oran
    const kB = scaleOf(b, ref.before), kA = scaleOf(a, ref.after);
    C('species').pass = kB > 0 && kB === kA;

    // "Tanecik türleri ve sayıları" geçmediyse neden: yeri olmayan tür | eksik tür | yalnız oran
    if (!C('species').pass) {
      const not = (x, y) => Object.keys(x).some((id) => !y[id]);
      res.speciesWhy = not(b, ref.before) ? 'exB' : not(a, ref.after) ? 'exA' : not(ref.before, b) ? 'miB' : not(ref.after, a) ? 'miA' : 'ratio';
    }

    res.pass = res.criteria.every((c) => c.pass);

    // Dönüt (öncelik sırası)
    if (!C('types').pass) {
      if (extra.length) {
        res.focusEl = extra[0];
        res.fb = { kind: 'bad', title: 'Model yeniden incelenmeli', text: `Tepkime sonrasında, tepkime öncesinde hiç olmayan <b>${elName(extra[0])}</b> atomları var. Bir tepkimede yeni bir atom türü ortaya çıkabilir mi? Tepkime sonrası bölümündeki tanecikleri gözden geçir.` };
      } else {
        res.focusEl = missing[0];
        res.fb = { kind: 'bad', title: 'Model yeniden incelenmeli', text: `Tepkime öncesindeki <b>${elName(missing[0])}</b> atomları tepkime sonrasında hiç yok. Atomlar yok olabilir mi? Bu atomlar tepkimeden sonra hangi tanecikte bulunabilir?` };
      }
    } else if (!C('counts').pass) {
      const e = mis[0];
      res.focusEl = e;
      res.fb = { kind: 'bad', title: 'Model yeniden incelenmeli', text: `Modelindeki <b>${elName(e)}</b> atomlarını yeniden say. Tepkime öncesi ve tepkime sonrası sayıların aynı olup olmadığını karşılaştır.` };
    } else if (!C('charge').pass) {
      res.fb = { kind: 'bad', title: 'Toplam yükü kontrol et', text: `Atom sayıları eşit ama toplam yük eşit değil: önce <b>${T.fmtCharge(qb)}</b>, sonra <b>${T.fmtCharge(qa)}</b>. İyonların yüklerini tek tek topla. Yükü olan hangi tanecik eksik ya da yanlış gösterilmiş olabilir?` };
    } else if (!C('rep').pass) {
      if (noChange) res.fb = { kind: 'bad', title: 'Tepkime olmamış', text: 'Atomlar korunuyor ama tepkime öncesi ve sonrasındaki tanecikler tamamen aynı; hiçbir yeni tanecik oluşmamış. Deneyde bir değişim gözlemlendi. Hangi tanecikler birleşip yeni bir tanecik oluşturmuş olabilir?' };
      else if (hclUsed) res.fb = { kind: 'bad', title: 'Tanecik dili', text: 'Hidroklorik asit bir sulu çözeltidir. Sulu ortamda hidrojen klorür tanecikleri molekül hâlinde mi kalır, yoksa iyonlarına mı ayrılır? Modelini buna göre düzenle.' };
      else if (solubleUsed) res.fb = { kind: 'bad', title: 'Tanecik dili', text: `Modelinde <b>${T.speciesLabel(solubleUsed)}</b> kristali var. Bu madde suda çözünür; sulu ortamda kristal hâlinde değil, birbirinden ayrı iyonlar hâlinde bulunur.` };
      else if (precipMissing) res.fb = { kind: 'bad', title: 'Gözlemini hatırla', text: 'Deneyde kabın dibine çöken bir katı (çökelek) gözlemiştin. Bu deneylerdeki iyonik katıları düzenli iyon örgüsüyle temsil ediyoruz. Modelinde bu katı nerede?' };
      else res.fb = { kind: 'bad', title: 'Tanecik dili', text: `Tepkime öncesinde <b>${T.speciesLabel(precipInBefore)}</b> katısı yoktu. Başlangıçta kaplarda hangi maddeler vardı?` };
    } else if (!C('species').pass) {
      const sb = new Set(Object.keys(b)), rb = new Set(Object.keys(ref.before));
      const sa = new Set(Object.keys(a)), ra = new Set(Object.keys(ref.after));
      const exB = [...sb].find((x) => !rb.has(x)), miB = [...rb].find((x) => !sb.has(x));
      const exA = [...sa].find((x) => !ra.has(x)), miA = [...ra].find((x) => !sa.has(x));
      if (exB) res.fb = { kind: 'bad', title: 'Tepkime öncesini kontrol et', text: `Tepkime öncesi bölümünde başlangıçtaki kaplarda bulunmayan bir tanecik var: <b>${T.speciesLabel(exB)}</b>. Kaplara hangi maddeleri koymuştuk ve bunlar hangi taneciklerle gösterilir?` };
      else if (miB) res.fb = { kind: 'bad', title: 'Tepkime öncesini kontrol et', text: 'Tepkime öncesi bölümünde bir tanecik türü eksik. İki kaptaki maddelerin hangi taneciklerle gösterildiğini düşün.' };
      else if (exA) res.fb = { kind: 'bad', title: 'Tepkime sonrasını kontrol et', text: `Tepkime sonrasındaki <b>${T.speciesLabel(exA)}</b> taneciği bu tepkimede oluşmaz. Gözlem kanıtını ve tepkime öncesindeki tanecikleri tekrar düşün.` };
      else if (miA) res.fb = { kind: 'bad', title: 'Tepkime sonrasını kontrol et', text: 'Atomlar dengede ama tepkime sonrasında bir tanecik türü eksik. Gözlemde gördüğün değişimi hangi tanecik açıklıyor?' };
      else res.fb = { kind: 'bad', title: 'Sayılar oranlı değil', text: 'Tanecik türlerin doğru! Ancak tanecik sayıları birbiriyle uyumlu değil. Her türden kaç tanecik tepkimeye girdiğini ve kaç tanecik oluştuğunu düşün.' };
    } else {
      res.fb = { kind: 'ok', title: 'Model başarıyla doğrulandı', text: 'Modelin; atom türlerinin, her türün atom sayısının ve toplam yükün korunması açısından bilimsel olarak tutarlı. Kimyasal türler de tepkimeye uygun.' };
    }
    return res;
  }

  /* ----------------------------------------------------------
     3) ATOM EŞLEME (önce → sonra)
     inst: [{uid, sid, atoms:[{el}]}]
     ---------------------------------------------------------- */
  function mapAtoms(beforeInst, afterInst) {
    const pairs = [];        // {b:[instIdx, atomIdx], a:[instIdx, atomIdx]}
    const usedB = beforeInst.map((x) => x.atoms.map(() => false));
    const usedA = afterInst.map((x) => x.atoms.map(() => false));

    // 1) Aynı tür (kristal olmayan) bütün olarak eşleşir — değişmeden kalan tanecikler
    const takenB = new Set();
    afterInst.forEach((ai, aIdx) => {
      if (T.SPECIES[ai.sid].kind === 'crystal') return;
      const bIdx = beforeInst.findIndex((bi, k) => !takenB.has(k) && bi.sid === ai.sid);
      if (bIdx < 0) return;
      takenB.add(bIdx);
      ai.atoms.forEach((_, j) => { pairs.push({ b: [bIdx, j], a: [aIdx, j] }); usedB[bIdx][j] = true; usedA[aIdx][j] = true; });
      ai.unchanged = true; beforeInst[bIdx].unchanged = true;
    });

    // 2) Kalan atomlar: öğe bazında, aynı kaynaktan gelmeyi tercih ederek
    const order = afterInst.map((x, i) => i).sort((p, q) => afterInst[q].atoms.length - afterInst[p].atoms.length);
    order.forEach((aIdx) => {
      const ai = afterInst[aIdx];
      const sources = {}; // bIdx -> kaç atom alındı
      // önce ağır/merkez atomlar
      const idxs = ai.atoms.map((_, j) => j).sort((p, q) => T.ELEMENTS[ai.atoms[q].el].r - T.ELEMENTS[ai.atoms[p].el].r);
      idxs.forEach((j) => {
        if (usedA[aIdx][j]) return;
        const el = ai.atoms[j].el;
        let best = null, bestScore = -1;
        beforeInst.forEach((bi, bIdx) => {
          bi.atoms.forEach((ba, k) => {
            if (usedB[bIdx][k] || ba.el !== el) return;
            const score = (sources[bIdx] || 0) * 10 + bi.atoms.length * 0.1 - k * 0.001;
            if (score > bestScore) { bestScore = score; best = [bIdx, k]; }
          });
        });
        if (best) {
          usedB[best[0]][best[1]] = true; usedA[aIdx][j] = true;
          sources[best[0]] = (sources[best[0]] || 0) + 1;
          pairs.push({ b: best, a: [aIdx, j] });
        }
      });
    });
    const lostB = [], newA = [];
    usedB.forEach((arr, i) => arr.forEach((u, j) => { if (!u) lostB.push([i, j]); }));
    usedA.forEach((arr, i) => arr.forEach((u, j) => { if (!u) newA.push([i, j]); }));
    return { pairs, lostB, newA };
  }

  /* ----------------------------------------------------------
     4) AÇIK UÇLU GEREKÇE (Aşama 7)
     ---------------------------------------------------------- */
  const IDEAS = [
    { key: 'tür', keys: ['atom tür', 'türü', 'türler', 'yeni atom', 'farklı atom', 'aynı atom', 'element'], label: 'atom türleri' },
    { key: 'sayı', keys: ['sayı', 'sayısı', 'sayıları', 'eşit', 'aynı kal', 'kadar', 'adet'], label: 'atom sayıları' },
    { key: 'korun', keys: ['korun', 'yok olmaz', 'yoktan var', 'kaybolmaz', 'yok edil', 'yeniden düzen', 'yeniden diz', 'yer değiştir', 'kütle'], label: 'korunum / yeniden düzenlenme' },
    { key: 'iyon', keys: ['iyon', 'sulu', 'çözün', 'kristal', 'örgü', 'çökel', 'katı'], label: 'iyon ve iyon örgüsü gösterimi' },
    { key: 'yük', re: /yük(?!se)/, label: 'toplam yük' },
    { key: 'gözlem', re: /gözle(m|di|n)|kabarc|çökel|köpü|duman|sıcaklık|ısın/, label: 'gözlem' }
  ];
  /* Korunum ilkesiyle çelişen ifadeler: yalnızca biçimlendirici uyarı içindir, puan değildir.
     Eşleşen ifade konu işaretinden önce metinden çıkarılır ("korunmaz" korunum sayılmaz). */
  const CONTRA = [
    /(\batom (tür|sayı)\S* )?\bkorunm(az|uyor|adı|amış|ayabilir)\w*/g,
    /(\S+ )?\b(yok|kayıp) ?ol(ur|uyor|du|muş|acak)\w*/g,
    /(\S+ )?\bkaybol(ur|uyor|du|muş)\w*/g,
    /\byoktan var ol(ur|uyor|du)\w*/g,
    /\byeni atom\w* (\S+ )?oluş(ur|uyor|tu|abilir)\w*/g,
    /\batom (tür|sayı)\S* (\S+ )?(değiş(ir|iyor|ti|ebilir)|art(ar|ıyor|tı)|azal(ır|ıyor|dı))\w*/g,
    /\bkütle\S* (\S+ )?(azal(ır|ıyor|dı)|art(ar|ıyor|tı))\w*/g
  ];
  function evaluateJustification(text) {
    let n = U.normTR(text);
    const contra = [];
    CONTRA.forEach((re) => { n = n.replace(re, (m) => { contra.push(m.trim().replace(/^(ve|ama|ile|da|de|ya) /, '')); return ' '; }); });
    const hits = IDEAS.filter((i) => (i.re ? i.re.test(n) : i.keys.some((k) => n.includes(k))));
    const words = U.wordCount(text);
    return { words, hits, missing: IDEAS.filter((i) => !hits.includes(i)), contra: [...new Set(contra)] };
  }
  /* Yönlendirme: yanıtta modele özgü hangi noktalara hiç değinilmemiş? Yalnız soru sormak içindir; doğruluğa karar vermez.
     broken: arkadaşının modeli · dönen gen: "iyonik bileşikler suda iyonlarına ayrılır" genellemesi yazılmış */
  const EL_TR = { Cl: 'klor', H: 'hidrojen', O: 'oksijen', K: 'potasyum', I: 'iyot', Na: 'sodyum' };
  function justifyGuide(text, broken) {
    const raw = U.plainChem(text || ''), n = U.normTR(text), open = [];
    const cb = T.countAtoms(broken.before), ca = T.countAtoms(broken.after);
    const mis = T.EL_ORDER.filter((e) => (cb[e] || 0) !== (ca[e] || 0));
    const COUNT = /\d|\b(bir|iki|üç|dört)\b|eksik|fazla|farklı|eşit|azal|art/i;
    const named = (s) => mis.some((e) => new RegExp('(^|[^A-Za-z])' + e + '(?![a-z0-9])', e.length > 1 ? 'i' : '').test(s) || (EL_TR[e] && U.normTR(s).includes(EL_TR[e])));
    if (mis.length && !raw.split(/[.!?\n]/).some((s) => named(s) && COUNT.test(s))) open.push('Arkadaşının modelinde hangi atom ' + (mis.length > 1 ? 'sayıları' : 'sayısı') + ' farklıydı?');
    if (T.totalCharge(broken.before) !== T.totalCharge(broken.after) && !n.split(/[.!?]/).some((s) => /yük(?!se)/.test(s) && /\d|sıfır|\bbir\b/.test(s))) open.push('Toplam yük önce ve sonra kaçtı?');
    (broken.ask || []).forEach(([q, re]) => { if (!re.test(n)) open.push(q); });
    const gen = n.split(/[.!?]/).some((s) => /(iyoni?k (bileşik|madde|katı)|tuzlar)/.test(s) && /suda/.test(s) && /iyon\S* ayrı(l(ır|ıyor|maktadır)|ş)/.test(s) && !/çözün|bazı|\bbu\b/.test(s));
    return { open, gen };
  }
  /* Öğretmenin dereceli puanlama ölçütleri (0 yok/yanlış · 1 kısmen · 2 doğru ve kanıtla destekli). Puanı öğretmen verir. */
  // öğretmenin puanlama anahtarı: [ölçüt, 0, 1]; "2 — Yeterli" sütunu hatalı modele özgüdür (T.BROKEN.*.rub)
  const RUBRIC = [
    ['Model kusurunu belirleme', 'Yanlış/eksik tanecik belirtilmemiş.', 'Bir kusur belirtilmiş, açıklaması eksik.'],
    ['Atom türleri ve her türün sayısı', 'Korunum yanlış açıklanmış.', 'Genel korunum ilkesi yazılmış.'],
    ['Toplam elektriksel yük', 'Yük yok veya yanlış.', 'Yükün korunduğu genel belirtilmiş.'],
    ['İyon ve örgü', 'Sulu tuzlar katı veya molekül gibi verilmiş.', 'İyonlaşma/çökelme belirtilmiş, türler eksik.'],
    ['Kanıtla geliştirme', 'Gözlem ya da düzeltme gerekçesi yok.', 'Gözlem veya değişiklik var, ilişki eksik.']
  ];

  T.Eval = { evaluateObservation, checkModel, mapAtoms, evaluateJustification, justifyGuide, RUBRIC, mention, tempSentence, recognize, scaleOf, CRITERIA, tempTrend };
})(window.TUY);
