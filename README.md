# Tepkimenin Üç Yüzü — Sanal Kimya Laboratuvarı

Lise öğrencileri için 7 aşamalı, three.js tabanlı bir tepkime modelleme stüdyosu. Öğrenci gerçekçi bir okul laboratuvarında deney yapar. Sonra tepkimeyi tanecik düzeyinde modeller, modeli sınar ve tepkimeyi üç gösterimle (makroskobik, tanecik, sembolik) ilişkilendirir.

## Çalıştırma

Kurulum gerekmez. Proje klasöründe basit bir sunucu başlatıp tarayıcıda açın:

```bash
python -m http.server 8765
```

Ardından tarayıcıda `http://localhost:8765` adresini açın. Site ayrıca GitHub Pages üzerinde yayındadır: <https://hakansirints.github.io/tepkime-uc-yuz/>. three.js (r158) site dosyalarıyla birlikte `js/vendor/three.min.js` içinde gelir; site hiçbir dış adrese bağlı değildir.

Her yüklemede `index.html` içindeki ortak sürüm etiketi (`?v=…`) yenilenir; böylece tarayıcılar eski dosyaları önbellekten kullanmaz.

İlerleme tarayıcıda (localStorage) saklanır; hiçbir veri internete gönderilmez. Sağ üstteki ev simgesi giriş sayfasına döner.

Arayüz Apple'ın "Liquid Glass" tasarım dilinden esinlenir: yarı saydam, bulanık cam yüzeyler ve hap biçimli denetimler. Açık ve koyu tema vardır; ilk açılışta sistem tercihi uygulanır.

Sağ üstteki dişli simgesiyle açılan ⚙️ **Ayarlar** menüsü:

- Üst sırada yuvarlak düğmeler: **Tema** (Aydınlık / Koyu), **Ses**, **Harfler** (3B atomların üstündeki element harfleri; simgedeki karbon atomunda "C" görünüyorsa açıktır), **Tam ekran** (tarayıcı destekliyorsa; iPhone Safari desteklemez) ve **Ortam** (Oda / Yalnızca masa).
- **Rehber** ve **Aşama haritası**.
- **Baştan başla**: üzerinde çalışılan deneyin 7 aşamadaki ilerlemesini siler; tamamlanan deneyler ve ayarlar kalır.

Masaüstünde deney masasının çevresinde bir laboratuvar odası görünür. Telefon ve tablette yalnızca masa yüklenir. Masaüstünde ⚙️ menüsündeki **Ortam** seçeneğiyle "Oda" ve "Yalnızca masa" arasında geçilir. Windows ya da Pardus/Linux yüklü etkileşimli tahtalarda da bu seçenek vardır; orada varsayılan "Yalnızca masa"dır.

## 7 aşama

| # | Aşama | Öğrenci ne yapar? |
|---|-------|-------------------|
| 1 | **Gözlem** | 12 tepkimeden birini seçer, gözlüğünü ve eldivenini takar, küçük beherdeki çözeltiyi büyük behere aktarır. Kabarcık, çökelek, sıcaklık değişimi ve duman gibi değişimleri izler, aktarmadan önce ilk, tepkime bitince son sıcaklığı termometreden okuyup kaydeder (±0,1 °C dışındaki değer kabul edilmez). Değerler bu modele aittir: derişimden hesaplanmaz, saat 12 kat hızlı akar; koşullar defterdeki "Model koşulları" satırında yazar. Gözlemini kendi cümleleriyle yazar. Üç ölçüt ayrı işaretlenir: kapta görülen, sıcaklığın yönü, ilk ve son değer. Yanlış sıcaklık yönü, kaynama ile gaz çıkışını karıştırma, yanlış gaz adı ve gözlem yerine yorum yazma ayrı dönüt alır. Metin ikinci kez anlaşılmazsa öğrenci gözlemini öğretmenine bırakıp ilerleyebilir; özette ve raporda "Öğretmen değerlendirmesi bekliyor" yazar. Bu aşamada formül yoktur, yalnızca madde adları kullanılır. Geri bildirim cevabı söylemez, yönlendirir. |
| 2 | **Modelini oluştur** | Tanecik havuzundan *Tepkime öncesi* ve *Tepkime sonrası* bölümlerine tanecik yerleştirir. Ortadaki *Tanecikler etkileşirken* bölümünde atomların yeniden düzenlenmesini izler. Canlı atom ve yük sayacı ve üç düzeyli destek vardır: yönlendirme, tanecik ipucu ve formül ipucu. |
| 3 | **Atom ve iyon takibi** | İzlenecek atomu içeren taneciğe dokunur, işaretli atomu animasyonda takip eder ve sonunda atomun hangi tanecikte olduğunu seçer. Ayrıca seyirci iyonu izler. |
| 4 | **Modeli sına** | Modeli çalıştırır. Yok olan ya da yoktan ortaya çıkan atomlar kırmızı görünür. Model beş ölçüte göre sınanır: atom türleri, her türün atom sayısı, toplam yük, iyon/örgü gösterimi ve tanecik türleri. Geri bildirim cevabı vermez (örneğin “oksijen atomlarını yeniden say…”). |
| 5 | **Üç gösterim** | Makroskobik kap, tanecik modeli ve denklem yan yana durur. Birinde bir öğe seçilince diğer ikisinde karşılığı vurgulanır. Hâl sembolleri (k, s, g, suda), katsayılar ve katalizör açıklanır. Aşama bir bağlantı sorusuyla biter. |
| 6 | **Gösterimler arasında geçiş yap** | Üç görevde iki gösterim verilir, eksik olanı öğrenci oluşturur: makro + denklem → tanecik modeli, model + denklem → gözlem tahmini, makro + model → katsayı ve hâl. |
| 7 | **Hatalı modeli geliştir** | Başka bir öğrencinin hatalı modeli verilir; hatalar baştan söylenmez. Öğrenci modeli çalıştırır, düzeltir ve düzeltmesini açık uçlu bir metinle gerekçelendirir. Sonunda öğrenme özeti gösterilir. |

## Güvenlik ve sanal deneyler

- Kurşun(II) nitrat + potasyum iyodür ile amonyak + hidroklorik asit (derişik) tepkimeleri **Yalnızca sanal deney** olarak işaretlidir; öğrencilerin bunları gerçek ortamda bireysel olarak yapması önerilmez. İşaret `js/data/reactions.js` içindeki `virtual: true` alanından gelir.
- Her tepkimenin gerçek laboratuvar notu vardır. Ağır metal içeren atıklar lavaboya dökülmez, ayrı toplanır.

## Aşama rehberi

Her aşamanın 3–6 adımlık kısa bir rehberi vardır.

- Öğrenci bir aşamaya ilk kez girdiğinde tanıtım kartı açılır. **Başla** rehberi başlatır, **Kendim keşfederim** kartı kapatır.
- Rehber öğrencinin kendi tepkimesinde, gerçek ekranda çalışır. Her adımda ilgili öğe vurgulanır, cevap söylenmez.
- Rehber istendiğinde aşama adının yanındaki **?** düğmesiyle ya da ⚙️ menüsündeki **Rehber** ile yeniden açılır.
- Kod `js/tutorial.js` dosyasındadır.

## Kazanımlar

- Kimyasal tepkimeyi gözlenebilir kanıtlarla tanır: gaz çıkışı, çökelek oluşumu, sıcaklık değişimi, renk değişimi, duman.
- Tepkimede atom türlerinin, her türün toplam atom sayısının ve toplam elektriksel yükün korunduğunu; gaz çıkan açık kapta gazın da hesaba katıldığını açıklar.
- Sulu çözeltideki maddeleri ayrı iyonlar, katı çökelekleri kristal yapı olarak modeller.
- Bir tepkimeyi makroskobik, tanecik ve sembolik düzeyde gösterir, gösterimler arasında geçiş yapar.
- Fiziksel hâl sembollerini ve katsayıları tanecik modeliyle ilişkilendirir.
- Bir modeli ölçütlere göre eleştirir, düzeltir ve gerekçelendirir.

## Tepkimeler

**Gaz çıkışı:**
- NaHCO₃ + HCl
- CaCO₃ (mermer) + HCl
- Na₂CO₃ + HCl
- H₂O₂ (KI katalizörlü)

**Isı ve duman:**
- HCl + NaOH
- NH₃ + HCl

**Çökelek:**
- Pb(NO₃)₂ + KI
- AgNO₃ + HCl
- Cu(NO₃)₂ + NaOH
- CaCl₂ + Na₂CO₃
- AgNO₃ + KI
- Cu(NO₃)₂ + Na₂CO₃

## Dosya yapısı

```
index.html            Arayüz iskeleti
css/style.css         Tema ve yerleşim
js/core/              Yardımcılar, ilerleme durumu, değerlendirici, ses
js/data/              Tanecik (tür) verisi ve 12 tepkime
js/lab/               3B laboratuvar: deney masası, oda (surround.js, yalnızca masaüstü), cam malzemeler, sıvı ve efektler (kabarcık, köpük, çökelek, duman, akış)
js/models/            Tanecik modelleri, çok panelli görüntüleyici, yeniden düzenlenme animasyonu, model kurucu, makro mini sahne
js/stages/stage1-7.js Her aşamanın akışı
js/tutorial.js        Aşama rehberleri
js/app.js             Aşama geçişleri, üst menü, ayarlar
js/mobile.js          Telefon ve dikey tablet düzeni (sekmeler, alt çubuk, klavye açıkken görünüm)
js/fullscreen.js      Ayarlardaki tam ekran düğmesi; iPhone'da "Ana Ekrana Ekle" kartı
js/scrollaid.js       Telefonda kaydırma yardımı (kenar şeridi, "↓" köşe düğmesi)
js/peekev.js          Laboratuvara göz atınca "Bu kapta neler oldu?" kanıt kartı
js/vendor/            three.js r158 (MIT lisansı, yerel kopya)
manifest.webmanifest  Ana ekrana ekleme bilgileri, icons/ simgeleri
```
