# Changelog

All notable changes to this project are documented here. Format: [Keep a Changelog](https://keepachangelog.com/).

## [3.1.3] - 2026-12-23

### Changed
- Sabit marka başlığı: popup üstünde artık **Scribd Download** + yerelleştirilmiş tagline, sürüm rozeti ve canlı durum göstergesi var; eski **Scribd Download for Web** adı yalnızca motor seçicisinde kalıyor.
- Popup UI/UX yenilendi: tek ana aç/kapa kartı, link indirme kartı, açılır ayarlar, tutarlı boşluk/hiyerarşi, erişilebilir odak halkaları, hareket azaltma desteği ve Lucide SVG ikon seti (emoji ikonlar kaldırıldı).
- `libs/i18n.js`: 8 dilde tüm bölümlerde birebir anahtar eşitliği sağlandı; eksik çeviriler ( kurulum/güncelleme durumları, `ready`, `step2`) tamamlandı, `"Scribd Download for Web"` alt başlığı kaldırıldı.
- README (EN/TR/DE), `ARCHITECTURE.md` ve `tests/self-check.mjs` v3.1.3 ile hizalandı; sessiz güncelleme açıklaması rozet/bildirim olmadan düzeltildi.

## [3.1.2] - 2026-12-23

### Changed
- `update.download` 8 dilde kısa "Güncelle / Update / Aktualisieren / Actualizar / Mettre à jour / Aggiorna / Atualizar / Обновить" etiketine indirildi; "Güncellemeyi indir" kaldırıldı.
- `update.check` tüm dillerde "Şimdi güncellemeleri kontrol et" anlamına getirildi; varsayılan HTML metni de güncellendi.
- Otomatik güncelleme tamamen sessiz: masaüstü bildirimi (`UpdateManager.notify` + `notifications` izni) ve uzantı rozeti (`↑`/`!`) kaldırıldı. Sürüm kontrolü ve sessiz kurulum/yeniden yükleme aynen devam eder.
- Ayarlarda otomatik güncelleme kapalıyken yeni sürüm varsa tek tıkla **Güncelle** butonu görünür; açıkken gizli kalır.

## [3.1.1] - 2026-12-23

### Fixed
- İngilizce `"working"` / `"İndiriliyor"` takılması: `libs/i18n.js` içindeki eksik `overlay` ve `popup` durum anahtarları 8 dilde tamamlandı; `I18n.t` artık anahtar adını ham metin olarak göstermiyor.
- `content.js`: `download_engine` geri çağrısının tamamlanma etiketini ezmesi engellendi; 120 sn polling kesintisi kaldırıldı, `complete`/`failed` kesin durumları butonu geri açıyor; `pipelineEnabled` kapatıldığında indirme başlatılmıyor.
- `background.js`: `download_engine` tek giriş noktasına indirgendi, `pipelineEnabled` kontrolü eklendi.
- `popup.js`: motorun İngilizce ilerleme mesajları ve güncelleme hata kodları yerine `phase` tabanlı yerel metinler gösteriliyor; Enter ile indirme, güncelleme bölümünde görsel hata/bekleme durumları.
- Güncelleme bildirimleri ve popup başlığı Scribd sayfasının gerçek favicon geometrisinden üretilen ikonlarla hizalandı.

### Added
- `tests/self-check.mjs`: 8 dil anahtarları, manifest/native-host origin uyumu, ikonlar ve JS sözdizimi için tek komutluk regresyon kontrolü.

## [3.1.0] - 2026-12-23

### Changed
- Native host canlı kalma süresi (stdin açık = host açık), genişletilmiş kurulum dizini keşfi ve 20 sn native timeout.

## [3.0.0] - 2026-12-23

### Removed
- Studocu motoru tamamen kaldırıldı: motor seçeneği, `engines/studocu/`, host izinleri, content script eşleşmeleri ve `debugger` izni silindi.

### Added
- İki Scribd PDF motoru, net adlarla: **Script PDF** (varsayılan, offscreen builder) ve **Scribd Download for Web** (eski vdownloaders pipeline).
- Script PDF motorunda indirmeden önce dosya adı sorma: kaydetme penceresi (`saveAs`) açılıyor, ad sayfadaki temiz belge adından önceden dolduruluyor.
- Görünür indirme ilerlemesi: sayfa butonu "Sayfalar işleniyor %N" gösteriyor, popup'ta ilerleme çubuğu; tamamlanınca/başarısız olunca butonlar geri açılıyor.
- Yeni ikonlar: yeşil gradient + "S" + indirme oku (16/28/32/48/128 px); popup başlığında yeni marka ikonu.

### Changed
- Popup yeniden tasarlandı: yeşil gradient başlık, motor seçici iki net seçenek, canlı ilerleme çubuğu, erişilebilir focus-visible stilleri.
- i18n: motor etiketleri ve alt başlık 8 dilde güncellendi; buton metni "mavi"→"yeşil"; overlay için `preparing`/`working`/`rendering`/`failed` anahtarları eklendi (EN/TR/DE, kalan diller EN'e düşer).

## [2.1.7] - 2026-12-22

### Changed
- Format seçici (PDF/DOCX/TXT) tamamen kaldırıldı — kaynak zaten PDF, diğer seçenekler sadece uzantı değiştiriyordu (gerçek dönüşüm yoktu). Program artık **her zaman PDF** indirir; dosya adı yanında sabit `PDF` etiketi durur.
- Küçültme tutamacı kartın üst ortasındaki çizgiden **sağ üstteki tanıdık minimize çizgisine** (`—`) taşındı; uygulama pencerelerindeki küçültme ikonu gibi.
- Küçültünce çıkan yuvarlak yeşil ikon artık **sürüklenebilir** — ekranın herhangi bir yerine taşınabilir; sürükledikten sonra bırakmak geri açmaz, sadece tıklamak geri açar.

## [2.1.6] - 2026-12-22

### Fixed
- Aşama 3 yeniden yazıldı: ilide sayfasındaki iframe zaten tam PDF URL'sini taşıyor, artık "DOWNLOAD FILE" butonuna **hiç basılmıyor** (canlı kanıt `clicks:0`). Buton yalnız iframe geç gelirse son çare olarak devreye girer.
- PDF URL bulunur bulunmaz sayfa donduruluyor (`window.stop()` + tüm form submit'leri iptal + tüm link/button tıklamaları engelli) — sayfa ne pahasına olursa olsun **yenilenmez**.
- 200 denemelik periyodik kontrolde tekrar tıklama yok; süre dolarsa yalnız net hata gösterilir, yenileme denemesi yapılmaz.

### Changed
- Küçültme tutamacı artık kartın **üstünde ince yatay çizgi** (hr gibi, 46px · 3px): yazısız, `role="button"`, `title`/`aria-label` ile etiketli; hover'da genişliyor.

## [2.1.5] - 2026-12-22

### Changed
- "Paralı İndir" seçeneği tamamen kaldırıldı: popup'tan satır, `content.js`'ten `showPaid` ayarı ve tüm paralı buton yüzeyleri silindi; eklenti aktif olduğu sürece geri gelmez.
- Overlay'de "Orijinal sayfalar gösterilmiyor · işlem otomatik" yazısı kaldırıldı; yerine üstte/altında sürüklenebilir tutamaç çizgisi var.
- Dil varsayılanı "Cihaz dili" (`auto`): `navigator.languages` izlenir, 8 dilde çevrilmiş seçenek ilk sırada gelir.

### Added
- Tutamaça tıklayınca veya sürükleyince overlay küçülür, orijinal site görünür ve sağ altta yuvarlak geri-aç ikonu kalır; ikona tıklayınca sayfa yenilenmeden overlay geri açılır.
- Otomatik güncelleme açıkken yeni sürüm popup'ta kendiliğinden görünür; ZIP otomatik indirildiğinde "güncellemeyi indir" yerine indirildi durumu gösterilir.

### Fixed
- Aşama 3 yenileme döngüsünün kök nedeni (`location.reload()` + form submit) tamamen kaldırıldı; `DOWNLOAD FILE` formu submit etmez, tek tıklama ile PDF URL'si yakalanır.
- Güncelleme kontrolü hata verdiğinde önceki geçerli durum korunur; geçici ağ/rate-limit hatası "güncelleme yok" diye yanıltmaz.

## [2.1.4] - 2026-12-21

### Fixed
- Aşama 3'teki yenileme/takılma döngüsü tamamen kaldırıldı: `DOWNLOAD FILE` artık yalnızca bir kez tıklanıyor, `tries === 80/160` tekrar tıklamaları silindi; URL gelmezse yenileme yerine net hata gösteriliyor.
- Yanlış format (`.htm/.html`) indirmesi engellendi: hem pipeline (`isDocUrl`/`normalizePdfUrl`) hem background doğrulaması sayfa URL'sini reddediyor, uzantı seçilen formatı zorluyor.

### Added
- Dosya adı yanına format comboboxu (PDF varsayılan · DOCX · TXT); seçim `downloadFormat` storage anahtarına yazılıyor, indirme mesajına `format` olarak geçiyor.
- `indir`e basınca anında "İndiriliyor…" göstergesi (nabız animasyonlu nokta), indirme bitince sonuç kartı.
- Ayarlardan "Otomatik sayfa kapatma" anahtarı (varsayılan açık): kapalıyken indirme/İptal sonrası sekme açık kalıyor.

## [2.1.3] - 2026-12-21

### Fixed
- İndirme başladıktan sonra sekme artık kendiliğinden kapanıyor (`chrome.tabs.remove` — `window.close()` kullanıcı açtığı sekmede çalışmıyordu); İptal butonu da aynı şekilde sekmeyi kapatıyor.
- "3. İndirmeye hazır" aşamasında takılıp sayfayı yenileme döngüsü düzeltildi: ilide iframe'inden artık tam PDF URL'si alınıyor (yalnız dosya adı değil), `DOWNLOAD FILE` yalnızca bir kez tıklanıyor.
- Otomatik güncelleme artık açılışta ve kurulumda kendiliğinden kontrol ediyor, yeni sürüm varsa ZIP'i sessizce indiriyor — "Kontrol et"e basmak gerekmiyor.

## [2.1.2] - 2026-12-21

### Added
- "Show original sites" açıkken her sayfada sağ altta yuvarlak yeşil geri-dön ikonu: tıklayınca ayar kapanır, sayfa yenilenir ve otomatik indirme overlay'i geri gelir.
- Tüm pipeline overlay metinleri (hazırlanıyor, adımlar, indirme dialog'u, hatalar, geri-dön ipucu) 8 dilde gerçekten çevrildi — popup dili seçimi overlay'e de uygulanır.

### Fixed
- Pipeline artık `libs/i18n.js` content script olarak yüklü; overlay çevirileri tanımsız kalmıyor.

## [2.1.1] - 2026-12-21

### Fixed
- `/vdoc/` "PDF bağlantısı alınamadı" hatası: site artık `a#btn-download` yerine `button.btn-primary` ("Download PDF", Turnstile'li POST form) kullanıyor. Pipeline her iki varyantı da destekliyor; buton tıklanınca aynı sekmede ilide'ye yönleniyor.
- "Dosya adı düzenlenemiyor" sorunu: ilide'nin Bootstrap modal'ı (`downloadModalCenter`) focus trap kurup klavyeyi kendi modalına çekiyordu. Dialog açılınca modal kapatılıyor,`.modal-backdrop` temizleniyor, input odağı yeniden kuruluyor ve `select()` kaldırılıyor — klavye ile ad artık gerçekten değişiyor.
- ilide `DOWNLOAD FILE` sonrası iframe geç yüklenirse 80. ve 160. saniyede tetikleme tekrarlanıyor.

## [2.1.0] - 2026-12-21

### Added
- Fully automated download pipeline inside the extension's own overlay — original `scribd.vdownloaders.com` and `ilide.info` pages are never shown.
- `/vdoc/` counter auto-skipped; "Download PDF" opened in the same tab (no new tab).
- `ilide.info` "DOWLOAD FILE" auto-triggered; PDF URL read directly from the viewer iframe.
- Editable filename dialog before download starts ("PDF İndir" + name field).
- Popup master enable/disable switch, "Show original sites" setting, settings section.
- New popup i18n keys in all 8 languages.

### Changed
- Automation moved from background `injectAutopilot` scripting to a `document_start` content script (`pipeline.js`).

### Fixed
- CSP violation: inline popup script moved to external `popup.js`.
- Empty "Language" label: missing i18n keys added in all languages.
- Removed "System Active" text from popup.

## [2.0.0] - 2026-12-21

### Added
- Site-integrated green download button using Scribd's native download icon (`download-arrow-into-tray`).
- All page "Download" surfaces (`multi-format-download-button`, `Download to read ad-free` links) replaced by our button.
- README in three languages following the profile style: English (default), Türkçe, Deutsch — with flag links, badges, socials and GitHub stats.

### Changed
- Button color set to brand green `#098647` everywhere (overlay + popup).
- Popup: EN/TR/DE first in language selector, device language pre-selected, trailing flag icons.
- Background: `activeTabId` now set when opening the external downloader — autopilot reliably fires.
- Version bumped to 2.0.0.

### Fixed
- "Slowing your browser" warning: removed dead keepalive port, startup GitHub fetch, observer storm (`querySelectorAll` on every mutation), and 563 KB of unused html2canvas/jsPDF injected into every page.
- Download regression: `activeTabId` guard was never populated; autopilot injection never ran.
- Missing i18n popup keys in de/es/fr/it/pt/ru (keys were showing instead of translations).

### Removed
- "How to use?" card from the popup.
- Split-dropdown grouped combobox on Scribd and the "Download free for 30 days" nav promo.
- `libs/shim.js`, `libs/html2canvas.min.js`, `libs/jspdf.umd.min.js` (unused).

## [1.2.1] - 2026-12-21
- Device-language default, green icon button, how-to removed, performance root causes fixed.

## [1.2.0] - earlier
- Auto-update tracking, popup overhaul, 8 languages.

Maintained by Tarık Eler — https://github.com/tarikelertarnak
