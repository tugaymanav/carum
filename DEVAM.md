# Inkfall — devam notu

**Oyun:** Tepeden top düşer; oyuncu serbest çizgiler çizer, top yerçekimiyle düşüp çizgilerin açısına göre seker, hedef halkaya ulaşmalı.
Web önce (vanilla JS + canvas, derleme yok), sonra mobil. Arayüz İngilizce. "Inkfall" çalışma adı.

## Çalıştırma
- Oyun: `index.html` dosyasını tarayıcıda aç.
- Çözücü: `node tools/solve.cjs [id] [--budget N] [--json]` — her seviye için 1–3 düz çizgilik, **sağlam** (uçlar ±3 kayınca da %75+ kazanan) çözüm arar.
- Tarayıcı testi: `node tools/solve.cjs --json > tools/solutions.json && node tools/browser-test.cjs` — başsız Chrome'da tüm seviyeleri oynar, `tools/test-out/` altına ekran görüntüsü yazar.

## Yapı
- `js/physics.js` — sabit adımlı (1/120 s, 4 alt adım) top–doğru parçası fiziği. Tarayıcı ve Node aynı kodu kullanır → çözücü sonuçları oyunla birebir aynı.
- `js/levels.js` — 12 seviye (6 öğretici + 6 engelli). Dünya 400x700. Engel: `wall` (seker), `hazard` (kırmızı, kaybettirir).
- `js/game.js` — çizim (RDP sadeleştirme), mürekkep, durumlar (edit/run/win/lose), yıldızlar, localStorage kayıt.

## Kurallar (şu anki)
- Önce çiz, sonra **Drop**. Kaybedince top 0.9 s sonra başa döner, çizgiler kalır.
- Mürekkep sınırı seviyeye göre; yıldız: ≤%35 mürekkep 3★, ≤%65 2★, üstü 1★.
- Çizgi en az 40 birim (kısa "nokta" çizgilerle saptırma istismarını engeller). Topun başlangıç noktasının dibine çizilemez.

## Bilinen tasarım bulguları
- Sekme canlı (e=0.72): çoğu seviye **tek kısa çizgiyle** çözülebiliyor. Zorluk şimdilik açı hassasiyetinden geliyor.
  Sonraki seviyelerde doğrudan yolları kapatan engel düzenleri gerekli; çözücünün "en az çizgi sayısı / en az mürekkep" çıktısı zorluk ölçütü olarak kullanılabilir.

## Sıradaki fikirler
- Kullanıcı geri bildirimi: fizik hissi (sekme, yerçekimi), çizim-sonra-bırak mı yoksa top düşerken çizmek mi?
- Ses, hedefe girişte efekt, seviye sayısını artırma, hareketli engeller, farklı yüzeyler (yapışkan/zıplatan).
- Mobil: Capacitor ile sarma (kod zaten dokunmatik + dikey ekran uyumlu).
