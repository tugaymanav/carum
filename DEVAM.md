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
  3. `node tools/export-solutions.cjs` — oyundaki "Show solution" için js/solutions.js
  4. `node tools/browser-test.cjs` — başsız Chrome: çizim/döndürme/taşıma/çizgi sınırı/yasak bölge kontrolleri + tüm seviyeleri oynar; görüntüler `tools/test-out/`
- Seviye araçları (24 Kas):
  - `node tools/solve-all.cjs [ilk-son | id,id]` — çözücüyü 8 paralel süreçte çalıştırır, solutions.json'a birleştirir; çizgisiz kazanılan seviyeyi uyarır.
    (1. adımın yerine bunu kullan: 100 seviye ≈ 10 dk.)
  - `node tools/sheet.cjs ilk-son [çıktı.png]` — seviyeleri + çözüm yolunu tek PNG'de çizer (`tools/test-out/sheet-*.png`). Tasarım gözden geçirmek için.
    Tek seviyeyi büyük görmek: `SCALE=0.9 COLS=1 node tools/sheet.cjs 149-149 out.png` (virgüllü liste DESTEKLENMİYOR, takılır).
  - `QUICK=1 node tools/browser-test.cjs` — yalnız arayüz kontrolleri (seviye döngüsünü atlar, ~1 dk).
  - `node tools/search3.cjs id "bölge;bölge" "x,y;x,y" [--save]` — çok çizgili çözüm arar: çizgiler sırayla kurulur, her biri bir ara noktaya
    nişanlanır (ışın araması). Rastgele çözücünün bulamadığı 2–3 çizgili seviyeler için; `SEED=n` ile farklı tohum. (`search2.cjs` daha zayıf eski sürüm.)
  - `node tools/reorder.cjs 25 [--dry]` — 25+ bölümlerini zorluğa göre (kolaydan zora) sıralar, id'leri + çözüm dosyalarını yeniden numaralar; ipuçlu seviye başta kalır.

## Yapı
- `js/physics.js` — sabit adımlı (1/120 s, 4 alt adım) top–doğru parçası fiziği + `validLine` (çizgi kuralları). Tarayıcı ve Node aynı kodu kullanır.
- `js/levels.js` — **500 seviye** (101–150 Chapter 3, 151–200 Chapter 4, 201–500 Chapter 5–10, aşağıda). `CHAPTERS` = 50'lik chapter + oyun alanı teması (1–50 Sunny Skies/pastel, 51–100 Starlit Night/night).
  `SECTIONS` = 10'luk ara başlıklar: Basics, Obstacles, Precision, Bank Shots, Boxes | Tight Ink, Mazes, Chains, Long Chains, Master. Dünya 400x700.
  (26 Kas'a kadar 6–14'lük 10 bölüm vardı; içerik/sıra aynı kaldı, sadece gruplar 10'luk oldu. reorder.cjs artık SECTIONS kullanıyor.)
  Alanlar: `ink`, `star3?`, `maxLines?`, `noDraw?: [[x,y,w,h]]`, `preview?`, `obstacles: [{type:'wall'|'hazard', a, b, w?}]`.
- `js/themes.js` — chapter temaları: palet + arka plan çizicisi (+ isteğe bağlı her kare efekti `fx`); engel/hedef/top/çizgi ortak "chunky" stilde çizilir.
  Yeni chapter = THEMES'e girdi + CHAPTERS'a `{ name, from, theme }`. Arka plan önbelleğe alınır.
- `style.css` — menü + oyun çubukları her chapter'da aynı: **Soft Pastel (D)**, font Fredoka (yerel `fonts/fredoka-latin.woff2`, 29 KB).
- `js/game.js` — çizgi düzenleme, mürekkep, durumlar (edit/run/win/lose), yıldızlar, yol önizlemesi, localStorage (`carom.v1`).

## Chapter 3: Clockwork Garden — hareketli parçalar ve yardımcılar (27 Kas)
- Kullanıcı isteği: "seviyeler ilerledikçe hareketli engeller ya da yardımcılar dahil olsun". İş bilgisayarındaki benzer değişiklikler
  push edilmemişti; bu oturumda sıfırdan yapıldı (o makinede commit'lenmemiş iş varsa çakışabilir — önce oradakini kontrol et).
- 101–110 **Moving Parts**, 111–120 **Helpers**, 121–130 **Spring Timing**, 131–140 **Warp Lines**, 141–150 **Grand Clockwork** (27 Kas). Tema `garden` (nane→kayısı gökyüzü, soluk dişliler, çiçekli tepeler, mavi çizgi).
- Engel alanları (physics.js): `move: { by:[dx,dy], T, ph? }` (yumuşak ileri-geri), `spin: { rps, c? }` (döner; c yoksa orta nokta).
  Konum = topun düşüşünden beri geçen zaman → belirlenimci, önizleme/çözücü geçerli. Sekme göreli hızla (hareketli engel topu iter).
  Çizgi hareketli engelin içinden geçebilir (yalnız sabit engeller yasak).
- Yeni tipler: `spring` (yeşil ped; normal hız = max(gelen, 950) → ~450 birim zıplatır, enerji kaybı yok),
  `portal` `{a, b, r?, oneWay?}` (ağza giren top öbüründen aynı hızla çıkar), `bumper` `{c, r}` (topu merkezden dışarı iter, hız = max(gelen, 850)).
- **Bumper seviyesi yok:** uzun düşüşten sonra bumpera çarpan top çok kaotik (±3 kaymada %10–50 sağlam) — adil seviye kurulamadı.
  Fizik + çizim kodda duruyor; ileride düşük hızlı kullanım (top bumpera yakın başlar) denenebilir.
- Enerji kuralı (tasarım için): çizgiden seken top düştüğü yüksekliğin ~%52'sine çıkar. Yardımcıyı zorunlu kılmak için çizim alanını
  aşağıda tut (noDraw), hedefi "çizgiyle ulaşılamaz" yüksekliğe koy.
- Düzenlemede hareketli parça: t=0 konumu dolu + hareket yolu soluk hayaletler + döngüyle gidip gelen yarı saydam kopya.
- Tanıtım seviyeleri (101, 111, 112) `preview: Infinity` (tam yol, ipucu düğmesi gizli). Çözücü bu seviyelerde %50 sağlamlık kabul eder.
- Yeni araçlar: `node tools/mech-check.cjs [ilk-son]` (çözüm dondurunca/yardımcısız da kazanıyor mu),
  `node tools/solve.cjs id --plain` (yardımcısız + dondurulmuş çözüm arar — yardımcı seviyesinde ÇIKMAMALI),
  `node tools/design.cjs id [--r 32] [--yMax 300]` (tersten tasarım: yalnızca mekanikle ulaşılan, sağlam hedef noktası önerir).
- 113 High Jump (27 Kas, kullanıcı geçemedi): bulma %1.9 ve sezgisiz çözümdü. Yay hafif eğik (sola fırlatır), duvar alçak (330),
  çizgisiz atış hedefin yanından kaçar → tek çizgiyle ince ayar (bulma %19.7). Ders: yay seviyelerinde fırlatma yönünü yay versin.
- Doğrulama: 120/120 tarayıcıda kazanıldı; 111–120'nin hepsi --plain ile çözümsüz. 101–110'un çoğu kolay (bulma %10–50);
  102/105/107 çözümü hareketli parçadan kaçarak kazanıyor. Kullanıcı oynayıp zorluk geri bildirimi verecek.

- 121–150 (27 Kas): 30 taslak → 21'i ilk turda çözüldü, kalan 9 yeniden tasarlandı. Bölüm içi sıralama reorder.cjs 121 ile
  yapıldı; sonra içerik + çözüm takasıyla Grand Clockwork 150'de (final) bırakıldı (27 Kas: 147 Gauntlet III → Sky Hook ile değişti, aşağıya bak).
  Bulma oranları: Spring Timing %1–29, Warp Lines %0.3–41, Grand Clockwork %0.4–19. En zorlar (ilk sürüm): 140 %0.3, 139, 147, 149 (%0.4) — 140 ve 147 27 Kas'ta yeniden yapıldı.
  122 Spring Patrol II'de yay şart değil (zamanlama + çizgi yetiyor) — tek istisna; diğer yay/portal seviyeleri --plain ile çözümsüz.
- Tasarım dersleri: **düz yay kötü** (top dikey zıplar, çizgi fırlatışı değiştiremez) → eğik yay kullan. Top doğrudan yaya/portala
  düşmemeli (çizgisiz kazanma). Kapalı kutuda hedef + içinde portal çıkışı = portal kesin şart ve sağlam. Yay→yay zinciri kaotik.
  2–3 çizgili zincirler için önce `search3.cjs` (ara noktalı); hareketli engelleri yavaşlatmak sağlamlığı artırır.

## Chapter 4: Sunset Canyon (151–200) — 149 tarzı, üretilmiş seviyeler (27 Kas)
- Kullanıcı 149'u en çok sevdi, "bu mantıkta daha çok" istedi → Chapter 4. Tema `canyon` (themes.js): şeftali→leylak gün batımı, güneş,
  mesa katmanları; çizgi `#118ab2`, portal mor → pembe, geçmiş paleti temaya özel.
- Bölümler: 151–160 **Launch Pads** (1 yay + portal kutu), 161–170 **Cup Shots** (hedef havada üstü açık kupada, portal yok),
  171–180 **Twin Springs** (2 yay), 181–190 **Ricochet** (havada sekme duvarı/diken — çözüm en az birini kullanır), 191–200 **Summit** (karışık).
  151'de `hint` metni var. İsimler ilk yazımda `tools/names4.json`dan; reorder.cjs 151 sonrası levels.js asıl kaynak (write4 yeniden çalışırsa sıra/isim eşleşmesi bozulur).
- Akış (hepsi tools/):
  1. `node gen4.cjs <pad|cup|twin|rico|mix> <easy|mid|hard> <adet> <tohum> [sn] > gen-out/x.jsonl` — rastgele yerleşim; ağız/kupa yay
     fırlatışlarının nadir geçtiği yere; çizgisiz kaybetmeli, yay+portal çıkarılınca hiçbir çizgi kazanmamalı; zor katmanda ağız hedeften 150+ uzak.
  2. `node score4.cjs [--budget 12000]` — havuzu RESMÎ çözücüyle puanlar (findRate + wNat), `gen-out/scores.json` önbellek.
     (solve.cjs artık `LEVEL_FILE=x.json` kabul eder; DİKKAT: solve.cjs ilk sayısal argümanı id sanır → id'yi --budget'tan önce ver.)
  3. `node pick4.cjs` — bulma oranı bantlarıyla 5×10 seçer (Launch %8–45, Cup %3–25, Twin %2.5–15, Rico %1.5–10, Summit %0.3–3 + wNat ≤ 2),
     `lib4.presentable`: yuvarlanmış çözüm kazanmalı, top ekranın üstünden çıkmamalı, havadaki ekler süs olmamalı.
  4. `node write4.cjs` — levels.js'e 151–200 yazar (eski Chapter 4 bloğunu siler), çözümleri manual-solutions.json'a yedekler.
  5. solve-all 151-200 → star3 → mech-check → browser-test. Görsel: `POOL=gen-out/chapter4.jsonl SCALE=0.36 COLS=10 node sheet.cjs 1-50 out.png`.
- **Ders:** benim rastgele-çizgi ölçümüm (gen4 w1/w2/rAvg) zorluğu olduğundan yüksek gösterdi; ilk seçimde Summit bile çözücüyle %7–22
  çıktı (hedef portala yakınsa "hedefe yaklaş" tırmanması doğrudan ağza gider). Seçimde resmî bulma oranı kullan. Havuzda %1 altı aday çıkmadı
  (149 %0.4 hâlâ zirve); Summit %1–2.5. Kupa ve ricochet "kolay" katmanı neredeyse hiç üretilemiyor (doğal olarak zor mekanikler).
- Kullanıcı Chapter 4'ü oynayıp geri bildirim verecek.

## Chapter 5–10 (201–500): her 50 seviyede yeni mekanik (27 Kas, kullanıcı isteği)
- Kullanıcı: "500 bölüme kadar çıkalım, hep aynı mekanizmalar olmasın; her 50 bölümde oyuna yeni bir şey eklensin ki oyuncu merak etsin."
- Chapter'lar (tema · yeni): 5 Frozen Peaks `frost` · cam + kar (+ kazık) | 6 Windy Cliffs `cliffs` · rüzgâr | 7 Magnet Works `lab` · mıknatıs |
  8 Sunken Reef `reef` · su | 9 Switch Factory `factory` · düğme/kapı + yürüyen bant | 10 Cosmic Drift `cosmos` · yerçekimi bölgeleri (+ finalde hepsi).
- Menüde chapter kartında **"NEW · …"** etiketi (CHAPTERS[].feature), kilitliyken de görünür. Chapter'ın ilk seviyesi `preview: Infinity` + tanıtım metni;
  yeni öğe getiren bölümlerin ilk seviyesinde de `hint` (tools/chapters5.json).
- Fizik (physics.js, hepsi belirlenimci): `peg {c,r}`, `glass` (ilk gerçek sekmede kırılır → sim.broken), `ice` (sürtünmesiz; duvardan farkı az, tek başına
  kullanılmıyor), `snow` (E 0.05, güçlü fren: sekmez), `belt {speed}` (yüzey hızı a→b), bölgeler `{type:'wind'|'water'|'grav', rect}`
  (wind f:[ax,ay]; water drag/lift, kaldırma batma derinliğiyle yumuşak; grav g = yerçekimi çarpanı, eksi = ters), `magnet {c,r,k}` (k>0 çeker,
  ivme k·(1−d/r)), `button {c,id}` + `gate {a,b,id,open?}` (düğme aynı id'li kapıları çevirir → sim.pressed). Çizgi bölgelere çizilebilir;
  cam/kar/kapı/kazık/mıknatıs/düğme içinden geçemez. Çizim: themes.js Draw.{peg,glass,shards,ice,snow,belt,zone,magnet,button,gate}.
- Üretim: `gen5.cjs <chapter> <bölüm> <adet> <tohum> [sn]` → `gen-out/ch<N>/s<bölüm>.jsonl`; `score4.cjs --dir gen-out/ch<N>` (çözücü + çözümü saklar);
  `pick5.cjs <N>` (bölüm bantları: %8–45, 5–30, 4–25, 2.5–15, 0.4–6); `write5.cjs <N>` (levels.js + solutions.json + yedek; CHAPTERS/SECTIONS ekler).
  gen5 kuralları: mekanik etkisizleşince (cam/kar→duvar, rüzgâr/su/mıknatıs/yerçekimi/düğme kaldırılır, bant→duvar) hiçbir çizgi kazanmamalı;
  hedef mekaniğin devreye girdiği yolların nadir geçtiği, çizgiyle tek başına ulaşılamayan hücreye. Hedef türleri: open, cup, box (portal),
  lid (cam kapaklı kutu), gated (kapı kapaklı kutu; düğme kapı açıkken kazanan yolların üstüne).
  Dersler: havadaki parça alttan çizilen çizgiyle nadiren vurulur → tanıtım bölümlerinde parçayı **top sütununa** koy (colSeg); alan kuvvetleri
  (mıknatıs/rüzgâr) düşen topu büker,
  **RNG uyarısı:** solve.cjs/gen4/design/search araçlarındaki LCG `(seed*1103515245+12345)%2^31` çarpımı 2^53'ü aştığı için kısa döngüye giriyor
  (gen5'te aynı seviyeler tekrar üretildi → mulberry32'ye geçildi). solve.cjs'te hâlâ eski LCG var: bulma oranları tutarlı ama başlangıçlar tekrar
  ediyor olabilir; değiştirirsen tüm bulma oranları/star3 yeniden hesaplanmalı. "havada çarpma" kontrolü ivme sıçramasına bakar. `tools/shot.cjs` = tek ekran görüntüsü aracı.

## Kurallar (şu anki)
- Çizgiler **düz doğru parçası** (kullanıcı kararı 24 Kas). Bas = A, sürükle, bırak = B. Yeni çizgi seçili kalır: uç tutamağı → merkez etrafında
  360° döner (uzunluk sabit); ortasından → taşınır; tekerlek döndürür; Shift = 15° adım. Seçiliyken Undo → "Delete".
- Tüm çizgiler top düşmeden önce çizilir, sonra **Drop**. Fizik hissi kullanıcı onaylı. Kaybedince top 0.9 s sonra başa döner, çizgiler kalır.
- **Yol önizlemesi (26 Kas, kullanıcı kararı):** kullanıcı 31'e kadar oynadı, tam önizleme oyunu fazla kolaylaştırıyordu. Artık önizleme
  topun **ilk kez bir oyuncu çizgisine değdiği** ana kadar + ~0.3 s kuyruk (sekme yönü) gösterilir (physics.js `sim.lineTouch`).
  Tam yol yalnızca: öğretici seviyeler 1–10 (`TUTORIAL`), ipucu alınmış seviye. Kırmızıya giden yol X ile biter.
- **Deneme geçmişi (27 Kas, kullanıcı isteği):** son 5 atışın yolu (noktalı) + o atıştaki çizgiler (kesikli), her deneme kendi renginde
  (renk deneme numarasına bağlı; `theme.history` paleti, gece temasında parlak). Yeni olan belirgin, eskiler soluk. Aynı çizgilerle tekrar
  atış yeni deneme açmaz. Alanın altındaki şeritte "Tries" çipleri: dokununca yalnız o deneme + çizgi açıları, "↺ Restore" o çizgileri geri yükler.
- **Açı ince ayarı (27 Kas):** çizgi seçiliyken aynı şeritte `−` açı `+` ve `×0.1 / ×1 / ×10` adımı (localStorage `carom.step`).
  + = saat yönünün tersi (açı büyür). Basılı tutunca tekrarlar; klavyede ←/→. Engel/yasak bölgeye girecekse döndürmez (uyarı).
  Şerit sabit yükseklikte (46 px) — seçim değişince oyun alanı zıplamaz.
- **İpucu (💡, üst çubuk):** o seviyede tam yolu kalıcı açar. Jetonla (başlangıç 3, `carom.hints.v1`) ya da reklam izleyerek.
  Reklam şimdilik yer tutucu (`Ads.showRewarded`, 3 sn sayaç) — mobilde AdMob ödüllü reklamla değiştirilecek. Jeton kazanma yolu henüz yok
  (para kazanma konuşmasında karar verilecek). İpucu yıldızları kısıtlamıyor.
- Test kancası: `Game.debugFull = true` tüm seviyelerde tam önizleme (browser-test seviye döngüsü bunu kullanır), `Game.resetHints()`,
  `Game.history`, `Game.solo`, `Game.select(i)`, `Game.rotate(derece)`, `Game.angle(i)`.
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

## Uzak depo ve grafik
- GitHub: https://github.com/tugaymanav/carum (origin). Dallar: levels-100 (güncel), master. Her oturum sonunda commit + push.
- Kullanıcı 23. bölüme kadar oynadı, oyunu beğendi.
- 26 Kas: kullanıcı D Soft Pastel'i seçti + "her 50 seviye bir chapter, her chapter'ın oyun alanı teması ayrı, menü sabit" dedi. Uygulandı:
  chapter 1 = pastel (menüyle aynı), chapter 2 = Starlit Night (mor gece, ay, yıldızlar, tepeler). Menüde chapter kartı (tema önizleme + yıldız),
  sıradaki seviye turuncu çerçeveli. Tarayıcı testi 100/100. Kullanıcının temaları görüp geri bildirim vermesi bekleniyor.
- Görünen çizgi kalınlığı 6 (fizik 4), kırmızı dikenler fizik genişliğinden ~4 birim taşar — sezgisel tutarlılık için büyütme.
- design/styles.html: eski 4 stil karşılaştırması (A Neon, B Paper, C Billiard, D Pastel). Yeni chapter temalarına fikir kaynağı.
- 27 Kas kullanıcı geri bildirimi (iş PC): 139 tek yıldızla geçti; **140 imkânsız** gibiydi; **147 çok kolaydı** (tek çizgi 3★);
  **149 en sevdiği bölüm** — "nasıl çözeceğimi anladım ama çizgileri doğru yere doğru açıyla koymak uğraştırdı". Bu mantıkta daha çok seviye istiyor.
  - Ölçüm (rastgele çizgi yoklaması): eski 140 iki çizgide kazanır ama kazananların ±3 sağlamlığı ort. %6 (pratikte imkânsız);
    149: kazanma %0.6, sağlamlık %22 (zor ama adil); eski 147: tek çizgi %100 sağlam.
  - **"149 tarzı" tarif:** top kendiliğinden (ya da tek çizgiyle) **eğik yaya** düşer, yay fırlatır; hedef **kapalı kutuda**, yalnız havadaki
    **portal ağzından** girilir; çizim alanı altta (noDraw üst kısım). Oyuncu ne yapacağını görür, zorluk açı/konum hassasiyetinde.
    Hedef bant: rastgele 1–2 çizgide kazanma %0.4–1.5, kazananların sağlamlığı %20–50. Hareketli engel eklemek kazananı sıfırlıyor (kaotik).
    Portal ağzını topun düşüş sütununa koyma (çizgisiz kazanır). Ağzın yerini `design.cjs --r 22 --yMin 100 --yMax 300` ile bul.
  - Yeni **140 Launch Warp**: yay sağ altta, sola yukarı fırlatır; portal ağzı (284,155) → sol kutu. Bulma %8.8 (eski %0.3), 1–2 çizgi.
  - Yeni **147 Sky Hook**: top iki yayın arasına düşer; çizgi topu sağ yaya yollar, yay portala (160,250 r20) fırlatır → sağ kutu. Bulma %0.5.
  - Her ikisi --plain ile çözümsüz (portal şart).
- 27 Kas: 201–500 yazıldı (6 chapter × 5 bölüm × 10). Bölüm bulma oranları: 1–4. bölümler bantlarda; **5. (en zor) bölümler çoğunlukla %5–15,
  yalnız son 2–3 seviye %1–3** — bant (%0.4–6) dolmadı, 149 kadar zor değiller. Daha zor istenirse: RARE=1 ile çok daha fazla aday üret, ya da
  5. bölümlere 2 parça (ör. cam + rüzgâr) koyan yapılandırma ekle.
- **Günlük ödüller + Show solution (27 Kas, kullanıcı isteği — 122'ye kadar oynadı):** "çözüm yalnız kazanımla gelsin, günlük giriş ödülü olsun, 3–4 günde bir çözüm".
  7 günlük döngü: 💡1, 💡1, 💡2, **🔑**, 💡1, 💡2, **🔑+💡2** (çözüm 4. ve 7. gün). Gün atlanırsa döngü 1. güne döner. Gün = yerel takvim günü.
  Menüde sağ üstte 💡/🔑 sayıları + 🎁 (alınabilirse kırmızı nokta + sallanır); günün ilk menü açılışında pencere kendiliğinden açılır.
  Seviyede 🔑 düğmesi (ipucunun yanında; öğretici/preview:Infinity seviyelerde gizli): jeton harcar, `js/solutions.js`teki çizgileri yerleştirir,
  tam yol açılır; açılmış seviyede tekrar basınca bedava yerleşir. Çözüm çizgileri **aynen** atılırsa en fazla 1★ (oynatıcı kendi çizerse normal yıldız).
  Jeton yokken kutu "sıradaki çözüm N gün sonra" der ve günlük ödüle yönlendirir. Başlangıç çözüm jetonu 0. Kayıt: `carom.daily.v1`, `carom.sol.v1`.
  `js/solutions.js` üretilir: `node tools/export-solutions.cjs` (solutions.json → yoksa yedek; her çözüm oyunun fiziğiyle doğrulanır, 500/500).
  **Seviye/çözüm değiştikten sonra star3'ün ardından bunu da çalıştır.** Test kancaları: `Game.daily`, `Game.dayShift = n`, `Game.claim()`,
  `Game.resetDaily()`, `Game.giveSolutions(n)`, `Game.openDaily()`. browser-test'te j) bölümü (QUICK'te de çalışır).
  Para kazanma konuşmasında: 🔑 reklamla/satın alımla da verilsin mi, seri koruma (kaçırılan günü reklamla kurtarma) eklensin mi — karar bekliyor.
- Kullanıcı 122. seviyeye kadar oynadı (27 Kas). Sıradaki: Chapter 5–10 denensin (mekanikler anlaşılır mı, zorluk). Sonra para kazanma.

## Sıradaki fikirler
- Kullanıcı 25–100'ü denesin; zorluk eğrisi geri bildirimi (özellikle Chains/Master).
- Mağaza alt başlığını kesinleştir.
- Ses, hedefe girişte efekt, daha çok seviye, farklı yüzeyler (yapışkan/buz), rüzgâr bölgesi, bumper için düşük hızlı tasarım.
- Mobil: Capacitor ile sarma (kod dokunmatik + dikey ekran uyumlu).

## Telefonda oynama: PWA (30 Kas)
- Oyun artık PWA: `manifest.webmanifest`, `sw.js` (service worker), `icons/` (180/192/512 PNG). `index.html` service worker'ı yalnız http(s) üzerinde kaydeder (file:// ile açınca eskisi gibi çalışır).
- Yayın: GitHub Pages (dal `levels-100`, kök) → `https://tugaymanav.github.io/carum/`. iPhone Safari'de bir kez internetle aç → Paylaş → Ana Ekrana Ekle → sonra uçak modunda da açılır.
- `sw.js` önce ağı dener (3 sn), olmazsa önbellekten açar; push'tan sonra telefon bir sonraki internetli açılışta yeni sürümü alır.
- **Yeni JS/CSS/font dosyası eklenirse `sw.js` içindeki `DOSYALAR` listesine de ekle**, yoksa çevrimdışıyken bulunamaz.
- Ana ekrandaki uygulamanın kaydı (localStorage) Safari'dekinden ayrıdır.
