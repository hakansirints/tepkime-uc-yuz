/* 12 tepkime — makroskobik görünüm, tanecik modeli ve sembolik gösterim verisi.
   1. aşamada yalnızca madde ADLARI kullanılır; formüller 5. aşamada açılır. */
(function (T) {
  'use strict';

  /* safety: maddeye özgü risk, derişimle birlikte. conc: güvenlik kartındaki derişim etiketi (sayısal derişim tanımlı değil) */
  const R = {};
  const list = [];
  function def(o) { R[o.id] = o; list.push(o); o.no = list.length; }

  // Ortak yanılgı seçenekleri (havuzda yer alan çeldiriciler)
  const ACID_DISTRACT = ['HCl', 'H2'];

  /* ---------------- GAZ ÇIKIŞI ---------------- */
  def({
    id: 'nahco3_hcl',
    assume: 'Tepkime için yeterli miktarda asit bulunduğu kabul edilir. Asit az olursa hidrojen karbonatın bir kısmı tepkimeye girmeden kalır ve daha az gaz çıkar.',
    conc: 'Seyreltik çözelti',
    safety: 'Hidroklorik asit seyreltikken göz ve cildi tahriş edebilir; derişikken ciddi yanık yapar. Gaz çıkarken kabın ağzına yüz yaklaştırılmaz.',
    name: 'Sodyum hidrojen karbonat + Hidroklorik asit',
    fixed: { name: 'Sodyum hidrojen karbonat çözeltisi', state: 'sulu çözelti', vol: 110, color: 0xeef6fb, opacity: 0.2 },
    added: { name: 'Hidroklorik asit çözeltisi', state: 'sulu çözelti', vol: 55, color: 0xf2f8fc, opacity: 0.18 },
    obs: { type: 'gas', gas: { rate: 1.0, foam: 0.35, dur: 11 }, temp: 19.6 },
    evidence: { need: ['GAS'], support: ['COOL'], wrong: ['PRECIP', 'SMOKE'] },
    okText: 'Gaz oluşumuna işaret eden kabarcıklar gözlendi. Termometredeki küçük sıcaklık düşüşü de bir değişim olduğunu destekler.',
    before: { 'Na+': 1, 'HCO3-': 1, 'H+': 1, 'Cl-': 1 },
    after: { 'Na+': 1, 'Cl-': 1, 'H2O': 1, 'CO2': 1 },
    distractors: ['NaCl(k)', 'HCl', 'H2', 'O2', 'CO3 2-'],
    afterHint: 'Gözleminde kabarcıklar gördün; bu, bir gaz oluştuğuna işaret eder. Hidrojen karbonat iyonundaki atomlar yeniden düzenlenerek hangi gazı ve hangi sıvıyı oluşturabilir?',
    eq: {
      r: [{ c: 1, f: 'NaHCO₃', s: 'suda', sp: ['Na+', 'HCO3-'], m: 'fixed' }, { c: 1, f: 'HCl', s: 'suda', sp: ['H+', 'Cl-'], m: 'added' }],
      p: [{ c: 1, f: 'NaCl', s: 'suda', sp: ['Na+', 'Cl-'], m: 'solution' }, { c: 1, f: 'H₂O', s: 's', sp: ['H2O'], m: 'solution' }, { c: 1, f: 'CO₂', s: 'g', sp: ['CO2'], m: 'gas' }]
    },
    track: [{ el: 'C', from: 'HCO3-', name: 'karbon' }, { el: 'Na', from: 'Na+', name: 'sodyum', spectator: true }],
    quiz: { q: 'Verilen denklem ve tanecik modeliyle ilişkilendirdiğinde gözlediğin kabarcıklar hangi gazın oluşumuyla uyumludur?', ans: 'CO2' }
  });

  def({
    id: 'caco3_hcl',
    assume: 'Tepkime için yeterli miktarda asit bulunduğu kabul edilir. Asit az olursa mermerin bir kısmı tepkimeye girmeden kalır ve daha az gaz çıkar.',
    conc: 'Seyreltik çözelti',
    safety: 'Hidroklorik asit seyreltikken göz ve cildi tahriş edebilir; derişikken ciddi yanık yapar. Gaz çıkarken kabın ağzına yüz yaklaştırılmaz.',
    name: 'Kalsiyum karbonat + Hidroklorik asit',
    fixed: { name: 'Kalsiyum karbonat (mermer parçaları)', state: 'katı', vol: 0, solid: { color: 0xf3f1ea, kind: 'marble' } },
    added: { name: 'Hidroklorik asit çözeltisi', state: 'sulu çözelti', vol: 70, color: 0xf2f8fc, opacity: 0.18 },
    obs: { type: 'gas', gas: { rate: 0.85, foam: 0.25, dur: 14, fromSolid: true }, temp: 23.4, dissolveSolid: 0.55 },
    evidence: { need: ['GAS'], support: ['SOLID_SHRINK', 'WARM'], wrong: ['SMOKE'],
      custom: [{ keys: ['çökelti oluştu', 'çökelek oluştu', 'katı oluştu', 'çöktü'], fb: 'Dikkatli incele: yeni bir katı mı oluştu, yoksa kabın dibindeki katı parçaların yüzeyinden bir şeyler mi çıkıyor?' }] },
    okText: 'Mermer parçalarının yüzeyinden gaz kabarcıkları çıktığı ve katının zamanla küçüldüğü gözlendi.',
    before: { 'CaCO3(k)': 1, 'H+': 2, 'Cl-': 2 },
    after: { 'Ca2+': 1, 'Cl-': 2, 'H2O': 1, 'CO2': 1 },
    distractors: ['CaCl2(k)', 'HCl', 'H2', 'CO3 2-'],
    afterHint: 'Katı küçülürken kabarcıklar çıktı. Katıdaki kalsiyum iyonları suya geçer. Karbonat iyonu, hidrojen iyonlarıyla birlikte hangi gazı ve hangi sıvıyı oluşturabilir?',
    eq: {
      r: [{ c: 1, f: 'CaCO₃', s: 'k', sp: ['CaCO3(k)'], m: 'fixedSolid' }, { c: 2, f: 'HCl', s: 'suda', sp: ['H+', 'Cl-'], m: 'added' }],
      p: [{ c: 1, f: 'CaCl₂', s: 'suda', sp: ['Ca2+', 'Cl-'], m: 'solution' }, { c: 1, f: 'H₂O', s: 's', sp: ['H2O'], m: 'solution' }, { c: 1, f: 'CO₂', s: 'g', sp: ['CO2'], m: 'gas' }]
    },
    track: [{ el: 'C', from: 'CaCO3(k)', name: 'karbon' }, { el: 'Cl', from: 'Cl-', name: 'klor', spectator: true }],
    quiz: { q: 'Verilen denklem ve tanecik modeliyle ilişkilendirdiğinde gözlediğin kabarcıklar hangi gazın oluşumuyla uyumludur?', ans: 'CO2' }
  });

  def({
    id: 'na2co3_hcl',
    assume: 'Tepkime için yeterli miktarda asit bulunduğu kabul edilir. Asit az olursa karbonat iyonu önce hidrojen karbonata (HCO₃⁻) dönüşür ve gaz çıkışı azalır.',
    conc: 'Seyreltik çözelti',
    safety: 'Hidroklorik asit seyreltikken göz ve cildi tahriş edebilir; derişikken ciddi yanık yapar. Sodyum karbonat gözü tahriş eder. Köpüklenme olabileceği için kap yarıdan fazla doldurulmaz.',
    name: 'Sodyum karbonat + Hidroklorik asit',
    fixed: { name: 'Sodyum karbonat çözeltisi', state: 'sulu çözelti', vol: 110, color: 0xeef6fb, opacity: 0.2 },
    added: { name: 'Hidroklorik asit çözeltisi', state: 'sulu çözelti', vol: 60, color: 0xf2f8fc, opacity: 0.18 },
    obs: { type: 'gas', gas: { rate: 0.95, foam: 0.3, dur: 11 }, temp: 23.2 },
    evidence: { need: ['GAS'], support: ['WARM'], wrong: ['PRECIP', 'SMOKE'] },
    okText: 'Karışımda yoğun gaz kabarcıkları oluştu. Kabarcıklar yeni bir gaz oluştuğuna işaret eder; sıcaklık artışı da bu yorumu destekler.',
    before: { 'Na+': 2, 'CO3 2-': 1, 'H+': 2, 'Cl-': 2 },
    after: { 'Na+': 2, 'Cl-': 2, 'H2O': 1, 'CO2': 1 },
    distractors: ['NaCl(k)', 'HCl', 'H2', 'HCO3-'],
    afterHint: 'Kabarcıklar bir gaz oluştuğuna işaret eder. Karbonat iyonu ile hidrojen iyonları hangi gaz ve sıvıyı oluşturur? Sodyum ve klorür iyonları ne olur?',
    eq: {
      r: [{ c: 1, f: 'Na₂CO₃', s: 'suda', sp: ['Na+', 'CO3 2-'], m: 'fixed' }, { c: 2, f: 'HCl', s: 'suda', sp: ['H+', 'Cl-'], m: 'added' }],
      p: [{ c: 2, f: 'NaCl', s: 'suda', sp: ['Na+', 'Cl-'], m: 'solution' }, { c: 1, f: 'H₂O', s: 's', sp: ['H2O'], m: 'solution' }, { c: 1, f: 'CO₂', s: 'g', sp: ['CO2'], m: 'gas' }]
    },
    track: [{ el: 'C', from: 'CO3 2-', name: 'karbon' }, { el: 'Na', from: 'Na+', name: 'sodyum', spectator: true }],
    quiz: { q: 'Verilen denklem ve tanecik modeliyle ilişkilendirdiğinde gözlediğin kabarcıklar hangi gazın oluşumuyla uyumludur?', ans: 'CO2' }
  });

  def({
    id: 'h2o2_ki',
    conc: 'Seyreltik çözelti',
    safety: 'Hidrojen peroksit seyreltikken göz ve cildi tahriş edebilir; derişikken yakıcıdır ve köpük çok daha hızlı, sıcak çıkar. Köpük taşabilir; geniş bir kap kullanılır ve yüz kaba yaklaştırılmaz.',
    name: 'Hidrojen peroksit + Potasyum iyodür',
    fixed: { name: 'Hidrojen peroksit çözeltisi', state: 'sulu çözelti', vol: 100, color: 0xf3f9f4, opacity: 0.18 },
    added: { name: 'Potasyum iyodür çözeltisi', state: 'sulu çözelti', vol: 35, color: 0xf6f4ea, opacity: 0.2 },
    obs: { type: 'gas', gas: { rate: 1.0, foam: 1.0, dur: 13 }, temp: 31.5, tint: { color: 0xe7c46a, opacity: 0.42 } },
    evidence: { need: ['GAS'], support: ['WARM', 'FOAM', 'COLOR'], wrong: ['PRECIP', 'SMOKE'] },
    okText: 'Gaz kabarcıkları oluştu (köpük miktarı koşullara bağlıdır) ve karışım ısındı. Potasyum iyodür tepkimeyi hızlandırır ama kendisi harcanmaz.',
    why: { q: 'Bu gözlem ne anlatıyor?', a: 'Kabarcıklar gaz oluştuğuna işaret eder; bunu sıcaklık artışıyla birlikte yorumlarız. <b>Yan olay:</b> kaptaki sarımsı renk, iyodür iyonlarının çok küçük bir kısmının iyota (I₂) dönüşmesinden gelir; ana modelde gösterilmez. İyodür iyonları ana katalitik çevrimde yeniden oluşur.' },
    before: { 'H2O2': 2, 'K+': 1, 'I-': 1 },
    after: { 'H2O': 2, 'O2': 1, 'K+': 1, 'I-': 1 },
    distractors: ['H2', 'KNO3(k)', 'CO2', 'H+'],
    catalyst: 'KI',
    // özet ve rapordaki tanecik cümlesi: oluşan O₂ ve yeniden oluşan katalizör de geçer
    micro: '<b>H</b> atomu H₂O₂ taneciğinden H₂O taneciğine geçti; <b>O</b> atomları H₂O ve O₂ taneciklerinde. K⁺ değişmeden kaldı. <b>I⁻</b> katalizördür: harcanmadı, yeniden oluştu.',
    notes: { 'I-': '<b>Yan olay:</b> Kaptaki sarımsı renk, iyodür iyonlarının çok küçük bir kısmının iyota (I₂) dönüşmesinden gelir; ana modelde gösterilmez. İyodür iyonları ana katalitik çevrimde yeniden oluşur.' },
    modelNotes: ['<b>Yan olay:</b> Kaptaki sarımsı renk, iyodürün çok küçük bir kısmının iyota (I₂) dönüşmesinden gelir; ana modelde gösterilmez. İyodür iyonları ana katalitik çevrimde yeniden oluşur.'],
    afterHint: 'Kabarcıklar bir gaz oluştuğuna işaret eder. Hidrojen peroksit moleküllerindeki atomlar hangi gazı ve hangi sıvıyı oluşturabilir? Potasyum ve iyodür iyonları tepkimede harcanmaz.',
    eq: {
      cat: { f: 'KI', sp: ['K+', 'I-'], m: 'added' },
      r: [{ c: 2, f: 'H₂O₂', s: 'suda', sp: ['H2O2'], m: 'fixed' }],
      p: [{ c: 2, f: 'H₂O', s: 's', sp: ['H2O'], m: 'solution' }, { c: 1, f: 'O₂', s: 'g', sp: ['O2'], m: 'gas' }]
    },
    track: [{ el: 'H', from: 'H2O2', name: 'hidrojen' }, { el: 'K', from: 'K+', name: 'potasyum', spectator: true }],
    quiz: { q: 'Verilen denklem ve tanecik modeliyle ilişkilendirdiğinde gözlediğin kabarcıklar hangi gazın oluşumuyla uyumludur?', ans: 'O2' }
  });

  /* ---------------- ISI DEĞİŞİMİ / DUMAN ---------------- */
  def({
    id: 'hcl_naoh',
    conc: 'Seyreltik çözelti',
    safety: 'Sodyum hidroksit seyreltikken tahriş eder; derişimi arttıkça ağır yanık ve kalıcı göz hasarı yapar. Hidroklorik asit seyreltikken göz ve cildi tahriş edebilir; derişikken ciddi yanık yapar. Derişik çözeltiler karıştırılırsa karışım çok ısınıp sıçrayabilir. Cilde değerse bol suyla yıkanır.',
    name: 'Hidroklorik asit + Sodyum hidroksit',
    fixed: { name: 'Hidroklorik asit çözeltisi', state: 'sulu çözelti', vol: 90, color: 0xf2f8fc, opacity: 0.18 },
    added: { name: 'Sodyum hidroksit çözeltisi', state: 'sulu çözelti', vol: 70, color: 0xf3f6f8, opacity: 0.18 },
    obs: { type: 'heat', temp: 29.8 },
    evidence: { need: ['WARM'], support: ['CLEAR'], wrong: ['GAS', 'PRECIP', 'SMOKE'],
      custom: [{ keys: ['hiçbir şey olmadı', 'değişim olmadı', 'bir şey olmadı', 'değişmedi', 'olmadı'], fb: 'Gözle görülen bir değişim olmayabilir. Ölçüm aracına, yani termometreye bak: karıştırmadan önce ve sonra ne gösteriyor?' }] },
    okText: 'Karışım berrak kaldı ama sıcaklık belirgin biçimde arttı. Isı açığa çıkması bir kimyasal değişime işaret edebilir; ancak tek başına kesin kanıt değildir, çünkü bazı maddeler suda çözünürken de ısı verir.',
    before: { 'H+': 1, 'Cl-': 1, 'Na+': 1, 'OH-': 1 },
    after: { 'Na+': 1, 'Cl-': 1, 'H2O': 1 },
    distractors: ['NaCl(k)', 'HCl', 'H2', 'O2'],
    afterHint: 'Gözle görülen gaz ya da katı oluşmadı ama sıcaklık arttı. Hidrojen iyonu ile hidroksit iyonu birleşirse hangi molekül oluşur? Sodyum ve klorür iyonları ne olur?',
    eq: {
      r: [{ c: 1, f: 'HCl', s: 'suda', sp: ['H+', 'Cl-'], m: 'fixed' }, { c: 1, f: 'NaOH', s: 'suda', sp: ['Na+', 'OH-'], m: 'added' }],
      p: [{ c: 1, f: 'NaCl', s: 'suda', sp: ['Na+', 'Cl-'], m: 'solution' }, { c: 1, f: 'H₂O', s: 's', sp: ['H2O'], m: 'heat' }]
    },
    track: [{ el: 'O', from: 'OH-', name: 'oksijen' }, { el: 'Na', from: 'Na+', name: 'sodyum', spectator: true }],
    quiz: { q: 'Verilen denklem ve tanecik modeliyle ilişkilendirdiğinde gözlediğin sıcaklık artışı hangi taneciğin oluşumuyla uyumludur?', ans: 'H2O' }
  });

  def({
    id: 'nh3_hcl',
    virtual: true, // öğrenci gerçek ortamda kendisi yapmaz
    conc: 'Derişik çözelti',
    safety: 'Bu deneyde çözeltiler derişiktir: buharları solunum yollarına zarar verir, sıvıları ciddi yanık yapar. Bu deneyi gerçek ortamda kendin yapma.',
    name: 'Amonyak + Hidroklorik asit',
    fixed: { name: 'Amonyak çözeltisi', state: 'sulu çözelti', vol: 90, color: 0xf3f6f8, opacity: 0.18 },
    added: { name: 'Hidroklorik asit çözeltisi (derişik)', state: 'sulu çözelti', vol: 50, color: 0xf2f8fc, opacity: 0.18 },
    obs: { type: 'smoke', smoke: { amount: 1.0, dur: 10 }, temp: 28.4 },
    evidence: { need: ['SMOKE|WARM'], support: ['WARM', 'SMOKE'], wrong: ['PRECIP', 'GAS'] },
    okText: 'Kabın ağzında beyaz bir duman oluştu ve karışım ısındı. Bu beyaz duman bir aerosoldür: havada çok küçük katı tanecikler (amonyum klorür) içerir.',
    // Model gözlenen BEYAZ DUMANI anlatır: derişik çözeltilerden buharlaşan NH₃ ve HCl gazları kabın ağzında
    // birleşip katı NH₄Cl oluşturur. Gaz hâlinde HCl iyonlaşmaz, molekül olarak kalır (sulu HCl tepkimelerinin tersine).
    why: { q: 'Duman neden kabın ağzında oluşuyor?', a: 'Derişik amonyak ve hidroklorik asit çözeltilerinden sürekli <b>gaz</b> buharlaşır. NH₃ ve HCl gazları kabın ağzında, havada buluşur ve katı amonyum klorür oluşturur. Bu yüzden modelde tanecikler gaz hâlinde (g) gösterilir.<br><b>Kabın içinde</b> ise ayrı bir olay olur: NH₃(suda) + H⁺(suda) → NH₄⁺(suda). Cl⁻ bu olayda değişmez, seyirci iyondur. Karışım bu nötralleşme yüzünden ısınır. Duman bir gaz ürünü değil, katı bir aerosoldür.' },
    notes: {
      'NH3': 'Derişik amonyak çözeltisinden NH₃ gazı buharlaşır. Duman kabın ağzında, gazlar havada buluşunca oluştuğu için NH₃ burada gaz (g) olarak yazılır.',
      'HCl': 'Derişik hidroklorik asitten HCl gazı buharlaşır. Gaz hâlinde HCl iyonlarına ayrılmaz, molekül olarak kalır; bu yüzden burada HCl(g) yazılır.',
      'NH4Cl(k)': 'Beyaz duman, havada asılı çok küçük katı NH₄Cl taneciklerinden oluşan bir <b>aerosoldür</b>; gaz ürünü değildir. Kabın içinde ise NH₃ hidrojen iyonlarıyla tepkimeye girip NH₄⁺ oluşturur ve karışım ısınır.'
    },
    modelNotes: ['<b>İki olay:</b> Kabın içinde NH₃(suda) + H⁺(suda) → NH₄⁺(suda) olur, karışım ısınır; Cl⁻ seyirci iyondur. Bu model kabın ağzındaki beyaz dumanı gösterir: NH₃(g) + HCl(g) → NH₄Cl(k); duman katı bir aerosoldür, gaz ürünü değildir.', '<b>Güvenlik:</b> Derişik amonyak ve hidroklorik asit buharlarıyla gerçek uygulama yapılmaz.'],
    before: { 'NH3': 1, 'HCl': 1 },
    after: { 'NH4Cl(k)': 1 },
    distractors: ['NH4+', 'Cl-', 'H+', 'H2O'],
    afterHint: 'Kabın ağzındaki beyaz duman, havada asılı çok küçük katı taneciklerdir. Derişik çözeltilerden buharlaşan amonyak ve hidrojen klorür gazlarının molekülleri kabın ağzında birleşince hangi katı oluşur?',
    eq: {
      tag: 'Kabın ağzında (sanal gösterim)',
      inner: { label: 'Kabın içinde', html: 'NH₃<sub>(suda)</sub> + H⁺<sub>(suda)</sub> → NH₄⁺<sub>(suda)</sub>' },
      r: [{ c: 1, f: 'NH₃', s: 'g', sp: ['NH3'], m: 'fixed' }, { c: 1, f: 'HCl', s: 'g', sp: ['HCl'], m: 'added' }],
      p: [{ c: 1, f: 'NH₄Cl', s: 'k', sp: ['NH4Cl(k)'], m: 'smoke' }]
    },
    track: [{ el: 'H', from: 'HCl', name: 'hidrojen (HCl molekülündeki)' }, { el: 'N', from: 'NH3', name: 'azot' }],
    quiz: { q: 'Verilen denklem ve tanecik modeliyle ilişkilendirdiğinde gözlediğin beyaz duman hangi maddenin oluşumuyla uyumludur?', ans: 'NH4Cl(k)' }
  });

  /* ---------------- ÇÖKELEK ---------------- */
  def({
    id: 'pbno32_ki',
    assume: 'Çözeltilerin derişimi çökelek oluşacak kadar yüksek kabul edilir.',
    virtual: true, // öğrenci gerçek ortamda kendisi yapmaz
    safety: 'Kurşun bileşikleri seyreltik çözeltide de zehirlidir ve kurşun vücutta birikir. Bu deneyi gerçek ortamda kendin yapma. Ağır metal içeren atıklar lavaboya dökülmez, ayrı atık kabında toplanır.',
    name: 'Kurşun(II) nitrat + Potasyum iyodür',
    fixed: { name: 'Kurşun(II) nitrat çözeltisi', state: 'sulu çözelti', vol: 100, color: 0xf3f6f8, opacity: 0.17 },
    added: { name: 'Potasyum iyodür çözeltisi', state: 'sulu çözelti', vol: 55, color: 0xf3f6f8, opacity: 0.17 },
    obs: { type: 'precipitate', precip: { color: 0xf7c518, renk: ['sari'], amount: 1.0, style: 'fine' }, temp: 22.0 },
    evidence: { need: ['PRECIP'], support: ['COLOR'], wrong: ['GAS', 'SMOKE'] },
    okText: 'İki renksiz çözelti karışınca parlak sarı bir katı (çökelek) oluştu ve kabın dibine çöktü.',
    before: { 'Pb2+': 1, 'NO3-': 2, 'K+': 2, 'I-': 2 },
    after: { 'PbI2(k)': 1, 'K+': 2, 'NO3-': 2 },
    distractors: ['KNO3(k)', 'Pb2+', 'I-', 'H2O'],
    afterHint: 'Sarı renkli bir katı oluştu. Hangi iki iyon bir araya gelip katı (kristal) oluşturmuş olabilir? Diğer iyonlar çözeltide ne olur?',
    eq: {
      r: [{ c: 1, f: 'Pb(NO₃)₂', s: 'suda', sp: ['Pb2+', 'NO3-'], m: 'fixed' }, { c: 2, f: 'KI', s: 'suda', sp: ['K+', 'I-'], m: 'added' }],
      p: [{ c: 1, f: 'PbI₂', s: 'k', sp: ['PbI2(k)'], m: 'solid' }, { c: 2, f: 'KNO₃', s: 'suda', sp: ['K+', 'NO3-'], m: 'solution' }]
    },
    track: [{ el: 'Pb', from: 'Pb2+', name: 'kurşun' }, { el: 'K', from: 'K+', name: 'potasyum', spectator: true }],
    quiz: { q: 'Verilen denklem ve tanecik modeliyle ilişkilendirdiğinde gözlediğin sarı çökelek hangi maddenin oluşumuyla uyumludur?', ans: 'PbI2(k)' }
  });

  def({
    id: 'agno3_hcl',
    assume: 'Çözeltilerin derişimi çökelek oluşacak kadar yüksek kabul edilir.',
    conc: 'Seyreltik çözelti',
    safety: 'Gümüş nitrat seyreltikken de ciltte koyu leke bırakır ve gözü tahriş eder; derişikken yakıcıdır. Hidroklorik asit seyreltikken göz ve cildi tahriş edebilir; derişikken ciddi yanık yapar. Atıklar lavaboya dökülmez, ayrı atık kabında toplanır.',
    name: 'Gümüş nitrat + Hidroklorik asit',
    fixed: { name: 'Gümüş nitrat çözeltisi', state: 'sulu çözelti', vol: 100, color: 0xf3f6f8, opacity: 0.17 },
    added: { name: 'Hidroklorik asit çözeltisi', state: 'sulu çözelti', vol: 50, color: 0xf2f8fc, opacity: 0.18 },
    obs: { type: 'precipitate', precip: { color: 0xf4f4f0, renk: ['beyaz'], amount: 0.9, style: 'curdy' }, temp: 22.0 },
    evidence: { need: ['PRECIP'], support: ['COLOR'], wrong: ['GAS', 'SMOKE'] },
    okText: 'Karışımda süt beyazı bir katı (çökelek) oluştu ve sıvı bulanıklaştı.',
    before: { 'Ag+': 1, 'NO3-': 1, 'H+': 1, 'Cl-': 1 },
    after: { 'AgCl(k)': 1, 'H+': 1, 'NO3-': 1 },
    distractors: ['HCl', 'H2', 'Ag+', 'Cl-'],
    afterHint: 'Beyaz bir katı oluştu. Hangi iki iyon birleşip katı oluşturmuş olabilir? Geriye kalan iyonlar nerede bulunur?',
    eq: {
      r: [{ c: 1, f: 'AgNO₃', s: 'suda', sp: ['Ag+', 'NO3-'], m: 'fixed' }, { c: 1, f: 'HCl', s: 'suda', sp: ['H+', 'Cl-'], m: 'added' }],
      p: [{ c: 1, f: 'AgCl', s: 'k', sp: ['AgCl(k)'], m: 'solid' }, { c: 1, f: 'HNO₃', s: 'suda', sp: ['H+', 'NO3-'], m: 'solution' }]
    },
    track: [{ el: 'Ag', from: 'Ag+', name: 'gümüş' }, { el: 'N', from: 'NO3-', name: 'azot', spectator: true }],
    quiz: { q: 'Verilen denklem ve tanecik modeliyle ilişkilendirdiğinde gözlediğin beyaz çökelek hangi maddenin oluşumuyla uyumludur?', ans: 'AgCl(k)' }
  });

  def({
    id: 'cuno32_naoh',
    assume: 'Çözeltilerin derişimi çökelek oluşacak kadar yüksek kabul edilir.',
    conc: 'Seyreltik çözelti',
    safety: 'Bakır(II) nitrat yutulursa zararlıdır ve gözü tahriş eder; derişimi arttıkça risk büyür. Sodyum hidroksit seyreltikken tahriş eder; derişimi arttıkça ağır yanık ve kalıcı göz hasarı yapar. Atıklar lavaboya dökülmez, ayrı atık kabında toplanır.',
    name: 'Bakır(II) nitrat + Sodyum hidroksit',
    fixed: { name: 'Bakır(II) nitrat çözeltisi', state: 'sulu çözelti', vol: 100, color: 0x3aa0e0, opacity: 0.42 },
    added: { name: 'Sodyum hidroksit çözeltisi', state: 'sulu çözelti', vol: 60, color: 0xf3f6f8, opacity: 0.17 },
    obs: { type: 'precipitate', precip: { color: 0x3b8fd6, renk: ['mavi', 'turkuaz'], name: 'açık mavi', amount: 1.0, style: 'gel' }, temp: 23.0, tint: { color: 0xcfe6f2, opacity: 0.22 } },
    evidence: { need: ['PRECIP'], support: ['COLOR'], wrong: ['GAS', 'SMOKE'] },
    okText: 'Mavi çözeltide jel kıvamında açık mavi bir katı (çökelek) oluştu; sıvının mavi rengi açıldı.',
    before: { 'Cu2+': 1, 'NO3-': 2, 'Na+': 2, 'OH-': 2 },
    after: { 'Cu(OH)2(k)': 1, 'Na+': 2, 'NO3-': 2 },
    distractors: ['NaNO3(k)', 'H2O', 'Cu2+', 'OH-'],
    afterHint: 'Açık mavi renkli bir katı oluştu. Bakır(II) iyonu hangi iyonlarla bir araya gelip katı oluşturmuş olabilir?',
    eq: {
      r: [{ c: 1, f: 'Cu(NO₃)₂', s: 'suda', sp: ['Cu2+', 'NO3-'], m: 'fixed' }, { c: 2, f: 'NaOH', s: 'suda', sp: ['Na+', 'OH-'], m: 'added' }],
      p: [{ c: 1, f: 'Cu(OH)₂', s: 'k', sp: ['Cu(OH)2(k)'], m: 'solid' }, { c: 2, f: 'NaNO₃', s: 'suda', sp: ['Na+', 'NO3-'], m: 'solution' }]
    },
    track: [{ el: 'Cu', from: 'Cu2+', name: 'bakır' }, { el: 'Na', from: 'Na+', name: 'sodyum', spectator: true }],
    quiz: { q: 'Verilen denklem ve tanecik modeliyle ilişkilendirdiğinde gözlediğin açık mavi çökelek hangi maddenin oluşumuyla uyumludur?', ans: 'Cu(OH)2(k)' }
  });

  def({
    id: 'cacl2_na2co3',
    assume: 'Çözeltilerin derişimi çökelek oluşacak kadar yüksek kabul edilir.',
    conc: 'Seyreltik çözelti',
    safety: 'Kalsiyum klorür ve sodyum karbonat çözeltileri gözü tahriş eder; derişim arttıkça tahriş artar. Deneyden sonra eller yıkanır.',
    name: 'Kalsiyum klorür + Sodyum karbonat',
    fixed: { name: 'Kalsiyum klorür çözeltisi', state: 'sulu çözelti', vol: 100, color: 0xf3f6f8, opacity: 0.17 },
    added: { name: 'Sodyum karbonat çözeltisi', state: 'sulu çözelti', vol: 55, color: 0xeef6fb, opacity: 0.18 },
    obs: { type: 'precipitate', precip: { color: 0xf6f6f2, renk: ['beyaz'], amount: 0.95, style: 'fine' }, temp: 22.0 },
    evidence: { need: ['PRECIP'], support: ['COLOR'], wrong: ['GAS', 'SMOKE'] },
    okText: 'İki berrak çözelti karışınca beyaz bir katı (çökelek) oluştu; sıvı bulanıklaştı ve katı dibe çöktü.',
    before: { 'Ca2+': 1, 'Cl-': 2, 'Na+': 2, 'CO3 2-': 1 },
    after: { 'CaCO3(k)': 1, 'Na+': 2, 'Cl-': 2 },
    distractors: ['NaCl(k)', 'CO2', 'H2O', 'Ca2+'],
    afterHint: 'Beyaz bir katı oluştu. Kalsiyum iyonu hangi iyonla birleşip katı oluşturmuş olabilir? Sodyum ve klorür iyonları nerede kalır?',
    eq: {
      r: [{ c: 1, f: 'CaCl₂', s: 'suda', sp: ['Ca2+', 'Cl-'], m: 'fixed' }, { c: 1, f: 'Na₂CO₃', s: 'suda', sp: ['Na+', 'CO3 2-'], m: 'added' }],
      p: [{ c: 1, f: 'CaCO₃', s: 'k', sp: ['CaCO3(k)'], m: 'solid' }, { c: 2, f: 'NaCl', s: 'suda', sp: ['Na+', 'Cl-'], m: 'solution' }]
    },
    track: [{ el: 'Ca', from: 'Ca2+', name: 'kalsiyum' }, { el: 'Cl', from: 'Cl-', name: 'klor', spectator: true }],
    quiz: { q: 'Verilen denklem ve tanecik modeliyle ilişkilendirdiğinde gözlediğin beyaz çökelek hangi maddenin oluşumuyla uyumludur?', ans: 'CaCO3(k)' }
  });

  def({
    id: 'agno3_ki',
    assume: 'Çözeltilerin derişimi çökelek oluşacak kadar yüksek kabul edilir.',
    conc: 'Seyreltik çözelti',
    safety: 'Gümüş nitrat seyreltikken de ciltte koyu leke bırakır ve gözü tahriş eder; derişikken yakıcıdır. Atıklar lavaboya dökülmez, ayrı atık kabında toplanır.',
    name: 'Gümüş nitrat + Potasyum iyodür',
    fixed: { name: 'Gümüş nitrat çözeltisi', state: 'sulu çözelti', vol: 100, color: 0xf3f6f8, opacity: 0.17 },
    added: { name: 'Potasyum iyodür çözeltisi', state: 'sulu çözelti', vol: 50, color: 0xf3f6f8, opacity: 0.17 },
    obs: { type: 'precipitate', precip: { color: 0xf0d655, renk: ['sari'], name: 'açık sarı', amount: 0.9, style: 'curdy' }, temp: 22.0 },
    evidence: { need: ['PRECIP'], support: ['COLOR'], wrong: ['GAS', 'SMOKE'] },
    okText: 'Karışımda açık sarı renkli bir katı (çökelek) oluştu.',
    before: { 'Ag+': 1, 'NO3-': 1, 'K+': 1, 'I-': 1 },
    after: { 'AgI(k)': 1, 'K+': 1, 'NO3-': 1 },
    distractors: ['KNO3(k)', 'Ag+', 'I-', 'H2O'],
    afterHint: 'Açık sarı bir katı oluştu. Hangi iki iyon birleşmiş olabilir? Potasyum ve nitrat iyonları nerede kalır?',
    eq: {
      r: [{ c: 1, f: 'AgNO₃', s: 'suda', sp: ['Ag+', 'NO3-'], m: 'fixed' }, { c: 1, f: 'KI', s: 'suda', sp: ['K+', 'I-'], m: 'added' }],
      p: [{ c: 1, f: 'AgI', s: 'k', sp: ['AgI(k)'], m: 'solid' }, { c: 1, f: 'KNO₃', s: 'suda', sp: ['K+', 'NO3-'], m: 'solution' }]
    },
    track: [{ el: 'I', from: 'I-', name: 'iyot' }, { el: 'K', from: 'K+', name: 'potasyum', spectator: true }],
    quiz: { q: 'Verilen denklem ve tanecik modeliyle ilişkilendirdiğinde gözlediğin açık sarı çökelek hangi maddenin oluşumuyla uyumludur?', ans: 'AgI(k)' }
  });

  def({
    id: 'cuno32_na2co3',
    assume: 'Çözeltilerin derişimi çökelek oluşacak kadar yüksek kabul edilir.',
    conc: 'Seyreltik çözelti',
    safety: 'Bakır(II) nitrat yutulursa zararlıdır ve gözü tahriş eder; derişimi arttıkça risk büyür. Sodyum karbonat gözü tahriş eder. Atıklar lavaboya dökülmez, ayrı atık kabında toplanır.',
    name: 'Bakır(II) nitrat + Sodyum karbonat',
    fixed: { name: 'Bakır(II) nitrat çözeltisi', state: 'sulu çözelti', vol: 100, color: 0x3aa0e0, opacity: 0.42 },
    added: { name: 'Sodyum karbonat çözeltisi', state: 'sulu çözelti', vol: 55, color: 0xeef6fb, opacity: 0.18 },
    obs: { type: 'precipitate', precip: { color: 0x3fb3a3, renk: ['mavi', 'yesil', 'turkuaz'], amount: 1.0, style: 'fine' }, temp: 22.4, tint: { color: 0xc9e7ee, opacity: 0.22 } },
    evidence: { need: ['PRECIP'], support: ['COLOR'], wrong: ['SMOKE'] },
    okText: 'Mavi çözeltide turkuaz (mavi-yeşil) renkli bir katı (çökelek) oluştu.',
    why: { q: 'Bu gözlem ne anlatıyor?', a: 'Bu deneyde oluşabilen bazik bakır(II) karbonat çökeleği, basitleştirilmiş modelde CuCO₃ ile temsil edilmiştir; gerçek çökeleğin bileşimi koşullara bağlıdır.' },
    notes: { 'CuCO3(k)': 'Bu deneyde oluşabilen bazik bakır(II) karbonat çökeleği, basitleştirilmiş modelde CuCO₃ ile temsil edilmiştir; gerçek çökeleğin bileşimi koşullara bağlıdır.' },
    modelNotes: ['<b>Çökelek:</b> Bu deneyde oluşabilen bazik bakır(II) karbonat çökeleği, basitleştirilmiş modelde CuCO₃ ile temsil edilmiştir; gerçek çökeleğin bileşimi koşullara bağlıdır.'],
    simple: 'Gerçek çökelek bazik bakır(II) karbonat olabilir.', // ürün koşula bağlı: yazılar katıyı kesin CuCO₃ diye anmaz, "bu modelde" der
    before: { 'Cu2+': 1, 'NO3-': 2, 'Na+': 2, 'CO3 2-': 1 },
    after: { 'CuCO3(k)': 1, 'Na+': 2, 'NO3-': 2 },
    distractors: ['NaNO3(k)', 'CO2', 'Cu2+', 'H2O'],
    afterHint: 'Turkuaz renkli bir katı oluştu. Bakır(II) iyonu hangi iyonla birleşip katı oluşturmuş olabilir?',
    eq: {
      tag: 'Basitleştirilmiş model',
      r: [{ c: 1, f: 'Cu(NO₃)₂', s: 'suda', sp: ['Cu2+', 'NO3-'], m: 'fixed' }, { c: 1, f: 'Na₂CO₃', s: 'suda', sp: ['Na+', 'CO3 2-'], m: 'added' }],
      p: [{ c: 1, f: 'CuCO₃', s: 'k', sp: ['CuCO3(k)'], m: 'solid' }, { c: 2, f: 'NaNO₃', s: 'suda', sp: ['Na+', 'NO3-'], m: 'solution' }]
    },
    track: [{ el: 'Cu', from: 'Cu2+', name: 'bakır' }, { el: 'Na', from: 'Na+', name: 'sodyum', spectator: true }],
    quiz: { q: 'Verilen denklem ve tanecik modeliyle ilişkilendirdiğinde gözlediğin turkuaz çökelek bu modelde hangi maddeyle gösterilir?', ans: 'CuCO3(k)' }
  });

  /* Tür → tepkimedeki madde adı eşleşmesi (2. düzey ipucu için) */
  list.forEach((r) => {
    r.pool = Array.from(new Set([...Object.keys(r.before), ...Object.keys(r.after), ...r.distractors]));
  });

  /* Aşama 6 ve 7 için görev seçimi (ana tepkimeden farklı tepkimeler) */
  T.pickOther = function (preferred, mainId) {
    for (const id of preferred) if (id !== mainId) return R[id];
    return R[preferred[0]];
  };

  /* Aşama 7: bozuk modeller. sample: örnek yanıtın modele özgü bölümü · ask: yanıtta değinilmemişse sorulan modele özgü sorular [soru, değinildiğini gösteren sözler] */
  T.BROKEN = {
    caco3_hcl: {
      reaction: 'caco3_hcl', goz: 'gaz kabarcıkları', // açık uçlu sorudaki gözlem
      rub: ['HCl molekülü veya CaCl₂(k) gibi somut kusurlar doğru belirlenmiş.', 'H 1 → 2 veya Cl 1 → 2 gibi somut örnekle ve düzeltme sonrası eşitlikle gerekçelendirilmiş.', 'Toplam yükün ilk modelde de 0 → 0 olduğu, hatanın başka ölçütlerde bulunduğu açıklanmış.', 'Sulu H⁺, Cl⁻ ve Ca²⁺ iyonları, CaCO₃ örgüsü ve seyirci Cl⁻ bağlama uygun açıklanmış.', 'Kabarcık gözlemi ve model ölçütleriyle hangi değişikliğin niçin yapıldığı gerekçelendirilmiş.'],
      before: { 'CaCO3(k)': 1, 'HCl': 1 },
      after: { 'CaCl2(k)': 1, 'H2O': 1, 'CO2': 1 },
      story: 'Bir öğrenci <b>kalsiyum karbonat (mermer) + hidroklorik asit</b> tepkimesi için bu modeli oluşturmuş. Deneyde mermerden kabarcıklar çıkmış ve katı küçülmüştü.',
      // yanılgı: güçlü asit molekül hâlinde kalır, çözünen tuz katıdır
      sample: 'İlk modelde H ve Cl sayıları 1’den 2’ye çıkıyordu. Asidi 2H⁺ ve 2Cl⁻, çözünen tuzu Ca²⁺ ve 2Cl⁻ ile gösterdim. Kabarcık gözlemi CO₂(g) oluşumuyla uyumludur. Cl⁻ çözeltide kaldı.',
      ask: [['HCl ve CaCl₂’yi niçin ayrı iyonlarla gösterdin?', /iyon|çözün|elektrolit/], ['Gördüğün kabarcıklar modeldeki hangi ürünle ilişkili?', /kabarc|co2|karbon ?dioksit|gaz/]]
    },
    cacl2_na2co3: {
      reaction: 'cacl2_na2co3', goz: 'beyaz çökelek', // açık uçlu sorudaki gözlem
      rub: ['CaCl₂(k), eksik iyonlar veya NaCl(k) gibi somut kusurlar doğru belirlenmiş.', 'Cl 2 → 1 gibi somut örnekle ve düzeltme sonrası eşitlikle gerekçelendirilmiş.', '−1 → 0 hatası ve düzeltilmiş modelin 0 → 0 sonucu açıklanmış.', 'Sulu iyonlar, CaCO₃ örgüsü ve seyirci iyonlar bağlama uygun açıklanmış.', 'Beyaz çökelek ve model ölçütleriyle hangi değişikliğin niçin yapıldığı gerekçelendirilmiş.'],
      before: { 'CaCl2(k)': 1, 'Na+': 1, 'CO3 2-': 1 },
      after: { 'CaCO3(k)': 1, 'NaCl(k)': 1 },
      story: 'Bir öğrenci <b>kalsiyum klorür + sodyum karbonat</b> tepkimesi için bu modeli oluşturmuş. Deneyde iki çözelti karışınca beyaz bir çökelek oluşmuştu.',
      // yanılgı: seyirci iyonlar da çöker, çözünmüş tuz kristaldir
      sample: 'İlk modelde Cl sayısı 2’den 1’e düşüyor, toplam yük −1’den 0’a değişiyordu. İki sulu tuzu tepkime oranına uygun olarak Ca²⁺, 2Cl⁻, 2Na⁺ ve CO₃²⁻ ile gösterdim. Beyaz çökelek gözlemi CaCO₃(k) oluşumuyla uyumludur. Na⁺ ve Cl⁻ çözeltide kaldı.',
      ask: [['CaCl₂ ve NaCl’yi niçin ayrı iyonlarla gösterdin?', /(cacl2|nacl|tuz|klorür)[^.!?]*(iyon|çözün|elektrolit|sulu|ca2\+)|(iyon|çözün|elektrolit|sulu|ca2\+)[^.!?]*(cacl2|nacl|tuz|klorür)/], ['Beyaz çökelek hangi iyon örgüsünü destekliyor?', /çökel|caco3|kalsiyum karbonat/]]
    },
    h2o2_ki: {
      reaction: 'h2o2_ki', goz: 'köpük', // açık uçlu sorudaki gözlem
      rub: ['Eksik H₂O₂ veya kaybolan K⁺ ve I⁻ gibi somut kusurlar doğru belirlenmiş.', 'O 2 → 4 veya I 1 → 0 gibi somut örnekle ve düzeltme sonrası eşitlikle gerekçelendirilmiş.', 'Toplam yükün ilk modelde de 0 → 0 olduğu, hatanın başka ölçütlerde bulunduğu açıklanmış.', 'H₂O₂ molekülü, katalizör I⁻ ve seyirci K⁺ bağlama uygun açıklanmış.', 'Köpük gözlemi ve model ölçütleriyle hangi değişikliğin niçin yapıldığı gerekçelendirilmiş.'],
      before: { 'H2O2': 1, 'K+': 1, 'I-': 1 },
      after: { 'H2O': 2, 'O2': 1 },
      story: 'Bir öğrenci <b>hidrojen peroksit + potasyum iyodür</b> tepkimesi için bu modeli oluşturmuş. Deneyde kaptan yoğun köpük taşmış ve kap ısınmıştı.',
      // yanılgı: katalizör harcanıp kaybolur, katsayı önemsizdir
      sample: 'İlk modelde H ve O sayıları 2’den 4’e çıkıyor, K ve I sayıları 1’den 0’a düşüyordu. 2H₂O₂ aldım. I⁻ katalizördür, harcanmaz; K⁺ ve I⁻ iyonlarını tepkimeden sonra da gösterdim. Köpük gözlemi O₂(g) oluşumuyla uyumludur.',
      ask: [['K⁺ ve I⁻ tepkimeden sonra niçin modelde olmalı?', /katalizör|harcanma|seyirci|ki |potasyum|iyodür|iyot/], ['Gördüğün köpük modeldeki hangi ürünle ilişkili?', /köpü|kabarc|o2(?! ?2)|oksijen gaz|gaz/]]
    },
    pbno32_ki: {
      reaction: 'pbno32_ki', goz: 'sarı çökelek', // açık uçlu sorudaki gözlem
      rub: ['Eksik I⁻ gibi somut kusur doğru belirlenmiş.', 'I 1 → 2 gibi somut örnekle ve düzeltme sonrası eşitlikle gerekçelendirilmiş.', '0 → −1 hatası ve düzeltilmiş modelin 0 → 0 sonucu açıklanmış.', 'Sulu iyonlar, PbI₂ örgüsü ve seyirci iyonlar bağlama uygun açıklanmış.', 'Sarı çökelek ve model ölçütleriyle hangi değişikliğin niçin yapıldığı gerekçelendirilmiş.'],
      before: { 'Pb2+': 1, 'NO3-': 2, 'K+': 1, 'I-': 1 },
      after: { 'PbI2(k)': 1, 'K+': 1, 'NO3-': 2 },
      story: 'Bir öğrenci <b>kurşun(II) nitrat + potasyum iyodür</b> tepkimesi için bu modeli oluşturmuş. Deneyde iki renksiz çözelti karışınca parlak sarı bir çökelek oluşmuştu.',
      // yanılgı: iyon oranı önemsiz, her iyondan bir tane yeter
      sample: 'İlk modelde I sayısı 1’den 2’ye çıkıyor, toplam yük 0’dan −1’e değişiyordu. Bir PbI₂ birimi için 2I⁻ gerekir; 2I⁻ ile birlikte 2K⁺ gösterdim. Sarı çökelek gözlemi PbI₂(k) oluşumuyla uyumludur. K⁺ ve NO₃⁻ çözeltide kaldı.',
      ask: [['K⁺ ve I⁻ sayısını niçin değiştirdin?', /(iki|2) ?[iı]|1:2|oran|formül birim|iyodür sayı|iyot sayı/], ['Sarı çökelek hangi örgüyü destekliyor?', /çökel|pbi2|kurşun(\(ii\))? iyodür/]]
    },
    nh3_hcl: {
      reaction: 'nh3_hcl', goz: 'beyaz duman', konu: 'oluşan yeni madde', // açık uçlu sorudaki gözlem
      rub: ['Yeni madde oluşmaması gibi somut kusur doğru belirlenmiş.', 'Atom sayılarının ilk modelde de eşit olduğu, bunun tek başına yetmediği açıklanmış.', 'Toplam yükün ilk modelde de 0 → 0 olduğu, hatanın başka ölçütlerde bulunduğu açıklanmış.', 'NH₃ ve HCl molekülleri ile NH₄Cl örgüsü bağlama uygun açıklanmış.', 'Beyaz duman ve model ölçütleriyle hangi değişikliğin niçin yapıldığı gerekçelendirilmiş.'],
      before: { 'NH3': 1, 'HCl': 1 },
      after: { 'NH3': 1, 'HCl': 1 },
      story: 'Bir öğrenci <b>amonyak + hidroklorik asit</b> tepkimesi için bu modeli oluşturmuş. Deneyde kabın ağzında beyaz bir duman oluşmuş, karışım ısınmıştı.',
      // yanılgı: duman yalnızca gazların karışımıdır, yeni madde oluşmaz (korunum var ama tepkime yok)
      sample: 'İlk modelde atom sayıları ve toplam yük korunuyordu, ama yeni madde oluşmamıştı. NH₃ ile HCl’nin birleşip NH₄Cl(k) oluşturduğunu gösterdim. Beyaz duman gözlemi NH₄Cl(k) oluşumuyla uyumludur. Korunum gereklidir, ama tek başına yetmez.',
      ask: [['Atom sayıları eşitken model niçin yine yanlıştı?', /değişme|aynı kal|tepkime (olma|gerçekleşme)|yeni (madde|tanecik)|nh4cl|amonyum/], ['Beyaz duman hangi yeni maddeyi destekliyor?', /duman|nh4cl|amonyum/]]
    },
    hcl_naoh: {
      reaction: 'hcl_naoh', goz: 'sıcaklık artışı', // açık uçlu sorudaki gözlem
      rub: ['Ürünlerde eksik H₂O gibi somut kusur doğru belirlenmiş.', 'H 2 → 0 veya O 1 → 0 gibi somut örnekle ve düzeltme sonrası eşitlikle gerekçelendirilmiş.', 'Toplam yükün ilk modelde de 0 → 0 olduğu, hatanın başka ölçütlerde bulunduğu açıklanmış.', 'Sulu H⁺ ve OH⁻ iyonları, H₂O molekülü ve seyirci iyonlar bağlama uygun açıklanmış.', 'Sıcaklık artışı ve model ölçütleriyle hangi değişikliğin niçin yapıldığı gerekçelendirilmiş.'],
      before: { 'H+': 1, 'Cl-': 1, 'Na+': 1, 'OH-': 1 },
      after: { 'Na+': 1, 'Cl-': 1 },
      story: 'Bir öğrenci <b>hidroklorik asit + sodyum hidroksit</b> tepkimesi için bu modeli oluşturmuş. Deneyde gözle görülür bir değişiklik olmamış ama termometre sıcaklığın arttığını göstermişti.',
      // yanılgı: nötrleşmede asit ve baz birbirini yok eder
      sample: 'İlk modelde H sayısı 2’den 0’a, O sayısı 1’den 0’a düşüyordu. H⁺ ile OH⁻ yok olmaz, birleşip H₂O oluşturur; bu yüzden modele H₂O ekledim. Sıcaklık artışı gözlemi bu tepkimeyle uyumludur. Na⁺ ve Cl⁻ çözeltide kaldı.',
      ask: [['Modele hangi taneciği niçin ekledin?', /h2o|(^|[^a-zçğıöşü])su(yu|yun|dur)?([^a-zçğıöşü]|$)|su molekül/]]
    }
  };
  /* Öğrencinin ana deneyine göre gelecek bozuk model: hiçbir öğrenci kendi türünü görmez, her model 2 deneye düşer */
  T.BROKEN_FOR = {
    nahco3_hcl: 'cacl2_na2co3', caco3_hcl: 'pbno32_ki', na2co3_hcl: 'cacl2_na2co3', h2o2_ki: 'pbno32_ki',
    hcl_naoh: 'nh3_hcl', nh3_hcl: 'caco3_hcl', pbno32_ki: 'caco3_hcl', agno3_hcl: 'nh3_hcl',
    cuno32_naoh: 'hcl_naoh', cacl2_na2co3: 'h2o2_ki', agno3_ki: 'hcl_naoh', cuno32_na2co3: 'h2o2_ki'
  };

  T.REACTIONS = R;
  T.REACTION_LIST = list;
})(window.TUY);
