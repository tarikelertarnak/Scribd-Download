# Scribd Download ⚡ v1.1

Scribd belgelerini yüksek kalitede indirmenizi sağlayan profesyonel tarayıcı eklentisi. **Chrome ve Firefox** destekli, **8 dil** otomatik algılamalı.

Geliştiren: **Tarık Eler** (https://github.com/tarikelertarnak).

## ✨ Özellikler
- **Çift Tarayıcı Desteği**: Chrome ve Firefox için ayrı paketler.
- **8 Dil**: İngilizce, Türkçe, Almanca, İspanyolca, Fransızca, İtalyanca, Portekizce, Rusça.
- **Otomatik Dil Algılama**: Cihaz/tarayıcı dilini algılar; desteklenmeyen dilde İngilizce gösterir. Popup'tan değiştirilebilir.
- **Paralı İndir Gizli**: Varsayılan olarak gizlidir; popup'taki *Eklenti ayarları → Paralı İndir butonunu göster* anahtarıyla geri getirilebilir.
- **Linkten İndirme**: Popup'a Scribd belge bağlantısını yapıştırıp doğrudan **İndir**'e basabilirsiniz (örn. `https://www.scribd.com/document/830424620/The-Official-Pokemon-Handbook-Deluxe-Edition-Maria-S-Barbo`).
- **Yüzen İndir Butonu**: Scribd sayfasında standart indirme butonu bulunamazsa sağ altta yüzen **İndir** butonu devreye girer.
- **Otomatik Güncelleme Takibi**: Eklenti GitHub Releases API'sini 12 saatte bir kontrol eder; yeni sürümde ikon rozeti + bildirim gösterir, tarayıcınıza uygun ZIP'i indirir. Popup'tan **Otomatik güncelleme** anahtarıyla kapatılabilir, **Şimdi kontrol et** ile elle tetiklenir. (Not: tarayıcılar eklentiyi kendiliğinden kuramaz; indirilen ZIP'in kurulumu bir kez onaylanır.)
- **Dil**: Arayüz cihaz dilini algılar; bilinmeyen dilde İngilizce kullanılır. Dil seçicide **İngilizce / Türkçe / Almanca** en üstte, cihaz dili seçili gelir; diğer diller listelenir. Popup **How to use?** bölümünü kaldırdı; indirme butonu yeşil (#098647) ve ikonlu.
- **Yüksek Kaliteli PDF**: Belgeleri orijinal görüntüler üzerinden yakalar.
- **Akıllı İsimlendirme**: Belge başlığını bulup dosyayı düzgün kaydeder.
- **Modern Tasarım**: Shadow DOM izolasyonlu, sade ve erişilebilir arayüz.

## 📥 İndir (En Son Sürüm)
**[Releases](https://github.com/tarikelertarnak/Scribd-Download/releases/latest)** sayfasından tarayıcınıza uygun ZIP'i indirin:
- `Scribd-Download-vX-chrome.zip` → Chrome / Edge / Brave
- `Scribd-Download-vX-firefox.zip` → Firefox

## 🛠️ Kurulum
**Chrome / Edge / Brave**
1. Chrome ZIP'ini indirip bir klasöre çıkarın.
2. `chrome://extensions/` adresini açın, **Geliştirici Modu**'nu etkinleştirin.
3. **Paketlenmemiş öğe yükle** → çıkardığınız klasörü seçin.

**Firefox**
1. Firefox ZIP'ini indirip bir klasöre çıkarın.
2. `about:debugging#/runtime/this-firefox` adresini açın.
3. **Geçici Eklenti Yükle** → klasör içindeki `manifest.json` dosyasını seçin.

## 🌐 Diller
Cihaz diliniz otomatik algılanır. Desteklenmeyen bir dil varsa arayüz İngilizce açılır. Değiştirmek için eklenti simgesine tıklayıp açılır menüden dil seçin; tercihiniz saklanır.

## 📖 Nasıl Kullanılır?
**Yöntem 1 — Sayfa üzerinden**
1. İndirmek istediğiniz Scribd belgesini açın.
2. Başlığın yanındaki mavi **İndir** butonuna tıklayın (buton yoksa sağ alttaki yüzen butonu kullanın).
3. Dosya hazırlanır ve otomatik olarak iner.

**Yöntem 2 — Linkten (popup)**
1. Eklenti simgesine tıklayın.
2. Scribd belge bağlantısını kutuya yapıştırın ve **İndir**'e basın.
3. İndirme sayfası açılır; dosya otomatik hazırlanır.

**Paralı butonu geri getirme:** Popup → *Eklenti ayarları* → *Paralı İndir butonunu göster* anahtarını açın.

---
*Yasal Uyarı: Bu araç sadece eğitim amaçlı geliştirilmiştir. Telif haklarına saygı duyunuz.*
