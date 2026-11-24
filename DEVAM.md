# Carom — devam notu

**Oyun:** Tepeden top düşer; oyuncu düz çizgiler çizer, top yerçekimiyle düşüp çizgilerin açısına göre seker, hedef halkaya ulaşmalı.
Web önce (vanilla JS + canvas, derleme yok), sonra mobil. Arayüz İngilizce. Ad: **Carom** (kullanıcı onayladı 24 Kas); mağaza alt başlığı geçici "Carom: Line Physics Puzzle" — kesinleşmedi. Klasör: carom/ (eski adı inkfall/).

## Çalıştırma
- Oyun: `index.html` dosyasını tarayıcıda aç. Tüm seviyeleri açmak için adrese `?all` ekle.
- Çözücü: `node tools/solve.cjs [id] [--budget N] [--json]` — 1–3 düz çizgilik **sağlam** çözüm arar (uçlar ±3 kayınca %75+ kazanan).
  Çıktı: en az mürekkep, en az çizgi sayısı, **bulma oranı** (tepe tırmanma başlangıçlarının yüzde kaçı çözdü — düşük = zor).
  Rastgele arama bulamazsa `tools/manual-solutions.json`'daki yedek çözümü aynı kurallarla doğrular (her seviyenin bir yedeği var).
- Seviyeleri değiştirdikten sonra tam akış (seviye başına paralel çalıştırmak hızlı):
  1. `node tools/solve.cjs --json > tools/solutions.json`
  2. `node tools/star3.cjs` — 3★ eşiklerini yeniden yazar
  3. `node tools/browser-test.cjs` — başsız Chrome: çizim/döndürme/taşıma/çizgi sınırı/yasak bölge kontrolleri + tüm seviyeleri oynar; görüntüler `tools/test-out/`
- Seviye araçları (24 Kas):
  - `node tools/solve-all.cjs [ilk-son | id,id]` — çözücüyü 8 paralel süreçte çalıştırır, solutions.json'a birleştirir; çizgisiz kazanılan seviyeyi uyarır.
    (1. adımın yerine bunu kullan: 100 seviye ≈ 10 dk.)
  - `node tools/sheet.cjs ilk-son` — seviyeleri + çözüm yolunu tek PNG'de çizer (`tools/test-out/sheet-*.png`). Tasarım gözden geçirmek için.
  - `node tools/search3.cjs id "bölge;bölge" "x,y;x,y" [--save]` — çok çizgili çözüm arar: çizgiler sırayla kurulur, her biri bir ara noktaya
    nişanlanır (ışın araması). Rastgele çözücünün bulamadığı 2–3 çizgili seviyeler için; `SEED=n` ile farklı tohum. (`search2.cjs` daha zayıf eski sürüm.)
  - `node tools/reorder.cjs 25 [--dry]` — 25+ bölümlerini zorluğa göre (kolaydan zora) sıralar, id'leri + çözüm dosyalarını yeniden numaralar; ipuçlu seviye başta kalır.

## Yapı
- `js/physics.js` — sabit adımlı (1/120 s, 4 alt adım) top–doğru parçası fiziği + `validLine` (çizgi kuralları). Tarayıcı ve Node aynı kodu kullanır.
- `js/levels.js` — **100 seviye, 10 bölüm** (`CHAPTERS`): Basics 1–6, Obstacles 7–12, Constraints 13–18, Precision 19–24,
  Bank Shots 25–36, Boxes 37–48, Tight Ink 49–60, Mazes 61–72, Chains 73–86, Master 87–100. Dünya 400x700.
  Alanlar: `ink`, `star3?`, `maxLines?`, `noDraw?: [[x,y,w,h]]`, `preview?`, `obstacles: [{type:'wall'|'hazard', a, b, w?}]`.
- `js/game.js` — çizgi düzenleme, mürekkep, durumlar (edit/run/win/lose), yıldızlar, yol önizlemesi, localStorage (`carom.v1`).

## Kurallar (şu anki)
- Çizgiler **düz doğru parçası** (kullanıcı kararı 24 Kas). Bas = A, sürükle, bırak = B. Yeni çizgi seçili kalır: uç tutamağı → merkez etrafında
  360° döner (uzunluk sabit); ortasından → taşınır; tekerlek döndürür; Shift = 15° adım. Seçiliyken Undo → "Delete".
- Tüm çizgiler top düşmeden önce çizilir, sonra **Drop**. Fizik hissi kullanıcı onaylı. Kaybedince top 0.9 s sonra başa döner, çizgiler kalır.
- **Yol önizlemesi tüm seviyelerde tam** (kullanıcı kararı 24 Kas — kısmi önizleme fazla zorlaştırıyordu). Kırmızıya giden yol X ile biter.
- Çizgi geçersiz: 40 birimden kısa, topun başlangıcına değiyor, **taralı yasak bölgeye** değiyor, **duvar/kırmızı engelin içinden geçiyor**.
- `maxLines`: üst çubukta "╱ kalan/toplam" çipi.
- Yıldız: 3★ ≤ `star3` (yoksa sınırın %35'i), 2★ ≤ (star3 + sınır)/2, üstü 1★. `star3` = çözücünün en az mürekkebi × 1.5 (en fazla sınırın %85'i).

## Tasarım bulguları
- Tam önizleme varken zorluk = kısıtlar (çizgi sınırı, yasak bölge, mürekkep) + engel düzeni + gereken çizgi sayısı.
- Çözücü insanın ilk denediği "topun altına çizgi" hamlesini de deniyor (başlangıçların %30'u); yine de bazı zincir sekmeleri bulamıyor
  (ör. 23 Double Back elle bulundu, sağlam %83).
- Ölçülen bulma oranları (yaklaşık): Basics %12–60, Obstacles %1–45, Constraints %2–40, Precision %0.5–10.
- **Fizik sınırı:** top durgun başlar; yana gidebileceği mesafe ≈ o ana kadar düştüğü yükseklik (45° atışta menzil ≈ 1.04 × düşüş).
  Topun hemen altından 250 birim yana gitmesini isteyen düzenler çözümsüz çıktı — engel uzunluklarını buna göre ayarla.
  Topun düştüğü sütunun tamamı taralıysa (çizilemiyorsa) ilk sekme imkânsız; bunu da kontrol et.
- 100 seviye (24 Kas): hepsi doğrulandı (±3 uç kaymasında %70+ sağlam çözüm), çizgisiz kazanılan yok, tarayıcı testinde 100/100.
  10 seviyenin çözümü search3/search2 ile bulundu (manual-solutions.json). Bölümler içinde zorluğa göre sıralı (testere dişi eğri).
  Boxes ve Bank Shots'ın bir kısmı hâlâ tek kısa çizgiyle çözülüyor (bulma %20–40) — kullanıcı kolay bulursa yasak bölgeyle zorlaştır.

## Uzak depo ve grafik (24 Kas)
- GitHub: https://github.com/tugaymanav/carum (origin). Dallar: levels-100 (güncel), master. Her oturum sonunda commit + push.
- Kullanıcı 23. bölüme kadar oynadı, oyunu beğendi. Sıradaki adım: **grafik yenileme**, sonra **para kazanma** konuşması.
- design/styles.html: aynı bölümü 4 stilde gösteren karşılaştırma (A Neon Night, B Paper Sketch, C Billiard Table, D Soft Pastel).
  Artifact: https://claude.ai/artifact/7shdAtRC1i4eR7J6UdMjZu — kullanıcının seçimi bekleniyor; seçilen stil game.js render + style.css içine taşınacak.

## Sıradaki fikirler
- Kullanıcı 25–100'ü denesin; zorluk eğrisi geri bildirimi (özellikle Chains/Master).
- Mağaza alt başlığını kesinleştir.
- Ses, hedefe girişte efekt, daha çok seviye, hareketli engeller, farklı yüzeyler (yapışkan/zıplatan).
- Mobil: Capacitor ile sarma (kod dokunmatik + dikey ekran uyumlu).
