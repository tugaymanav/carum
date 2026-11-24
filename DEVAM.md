# Carom — devam notu

**Oyun:** Tepeden top düşer; oyuncu serbest çizgiler çizer, top yerçekimiyle düşüp çizgilerin açısına göre seker, hedef halkaya ulaşmalı.
Web önce (vanilla JS + canvas, derleme yok), sonra mobil. Arayüz İngilizce. Ad: **Carom** (kullanıcı onayladı 24 Kas); mağaza alt başlığı geçici "Carom: Line Physics Puzzle" — kesinleşmedi. Klasör: carom/ (eski adı inkfall/).

## Çalıştırma
- Oyun: `index.html` dosyasını tarayıcıda aç.
- Çözücü: `node tools/solve.cjs [id] [--budget N] [--json]` — her seviye için 1–3 düz çizgilik, **sağlam** (uçlar ±3 kayınca da %75+ kazanan) çözüm arar.
- Tarayıcı testi: `node tools/solve.cjs --json > tools/solutions.json && node tools/browser-test.cjs` — başsız Chrome'da tüm seviyeleri oynar, `tools/test-out/` altına ekran görüntüsü yazar.

## Yapı
- `js/physics.js` — sabit adımlı (1/120 s, 4 alt adım) top–doğru parçası fiziği. Tarayıcı ve Node aynı kodu kullanır → çözücü sonuçları oyunla birebir aynı.
- `js/levels.js` — 12 seviye (6 öğretici + 6 engelli). Dünya 400x700. Engel: `wall` (seker), `hazard` (kırmızı, kaybettirir).
- `js/game.js` — çizim (RDP sadeleştirme), mürekkep, durumlar (edit/run/win/lose), yıldızlar, localStorage kayıt.

## Kurallar (şu anki)
- Çizgiler **düz doğru parçası** (serbest çizim yok — kullanıcı kararı 24 Kas). Bas = A noktası, sürükle, bırak = B.
  Yeni çizgi seçili kalır: uç tutamağını sürükle → merkez etrafında 360° döner (uzunluk/mürekkep sabit); ortasından sürükle → taşınır;
  fare tekerleği döndürür; Shift = 15° adım. Seçiliyken Undo düğmesi "Delete" olur.
- Tüm çizgiler top düşmeden önce çizilir, sonra **Drop**. Fizik hissi kullanıcı tarafından onaylandı.
- **Yol önizlemesi:** düzenlerken topun yolu noktalarla görünür (çizim sırasında canlı). `level.preview` = gösterilecek sekme sayısı;
  varsayılan: **tüm seviyelerde tüm yol** (kullanıcı kararı 24 Kas — kısmi önizleme fazla zorlaştırıyordu). Kırmızıya giden yol X ile biter.
  Zorluk artık önizlemeden değil, engel düzeni / mürekkep sınırı / dar açılardan gelmeli. Kaybedince top 0.9 s sonra başa döner, çizgiler kalır.
- Mürekkep sınırı seviyeye göre; yıldız: ≤%35 mürekkep 3★, ≤%65 2★, üstü 1★.
- Çizgi en az 40 birim (kısa "nokta" çizgilerle saptırma istismarını engeller). Topun başlangıç noktasının dibine çizilemez.

## Bilinen tasarım bulguları
- Sekme canlı (e=0.72): çoğu seviye **tek kısa çizgiyle** çözülebiliyor. Zorluk şimdilik açı hassasiyetinden geliyor.
  Sonraki seviyelerde doğrudan yolları kapatan engel düzenleri gerekli; çözücünün "en az çizgi sayısı / en az mürekkep" çıktısı zorluk ölçütü olarak kullanılabilir.

## Sıradaki fikirler
- Mağaza alt başlığını kesinleştir (ASO: "physics puzzle", "draw line", "bounce ball" aramaları).
- Ses, hedefe girişte efekt, seviye sayısını artırma, hareketli engeller, farklı yüzeyler (yapışkan/zıplatan).
- Mobil: Capacitor ile sarma (kod zaten dokunmatik + dikey ekran uyumlu).
