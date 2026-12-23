<div align="center">

# ⚡ Scribd Download

**v3.1.3** · Chrome & Firefox eklentisi · 8 dil

<img src="https://flagcdn.com/w20/gb.png" alt="EN" width="20" /> [English](README.md) · <img src="https://flagcdn.com/w20/tr.png" alt="TR" width="20" /> [Türkçe](README.tr.md) · <img src="https://flagcdn.com/w20/de.png" alt="DE" width="20" /> [Deutsch](README.de.md)

[![Sürüm](https://img.shields.io/badge/version-3.1.3-098647?style=flat-square)](https://github.com/tarikelertarnak/Scribd-Download/releases/latest)
[![Geliştiren](https://img.shields.io/badge/developed%20by-tarikelertarnak-181717?style=flat-square&logo=github)](https://github.com/tarikelertarnak)

</div>

---

## 🧠 Hakkında

**Scribd Download**, Scribd belgelerini tek tıkla yüksek kalitede PDF olarak indirmenizi sağlayan tarayıcı eklentisidir. Sayfadaki **her** "Download" alanını Scribd'in kendi indirme ikonuyla birlikte **marka yeşili (#098647)** butonumuzla değiştirir; gruplu açılır combobox ve nav'daki "Download free for 30 days" tanıtım butonu kaldırılır.

İki PDF motoru, ikisi de kaydetmeden önce dosya adını sorar:

| Motor | Çalışma şekli |
|---|---|
| **Script PDF** (varsayılan) | Gizli offscreen belgede PDF doğrudan Scribd sayfa verisinden üretilir; buton ve popup üzerinde canlı ilerleme, hazır olunca Kaydet penceresi |
| **Scribd Download for Web** | Klasik web indiricisinin tam otomatik eklenti içi katmanı; düzenlenebilir dosya adı penceresi, ara sayfalar hiç görünmez |

- 🌐 **8 dil**, cihaz dili otomatik algılanır (seçicide cihaz dili ilk sırada).
- 🧩 **Chrome + Firefox** paketleri GitHub Releases üzerinden.
- 🔄 **Sıfır dokunuşlu otomatik güncelleme**: yerel host + GitHub Releases API (12 saatlik kontrol, sessiz kurulum ve yeniden yükleme; bildirim veya rozet yok).
- ⚡ **Hafif**: Scribd sayfasına ağır PDF kütüphaneleri enjekte edilmez.

Geliştiren: **Tarık Eler** ([@tarikelertarnak](https://github.com/tarikelertarnak)).

## ✨ Özellikler

| Özellik | Ayrıntı |
|---|---|
| İki Scribd PDF motoru | Popup → *Eklenti ayarları*'ndan **Script PDF** ve **Scribd Download for Web** arasında geçiş |
| İki motorda da isim sorma | Kaydetmeden önce PDF dosya adını belirle |
| Canlı indirme ilerlemesi | Sayfa butonunda ve popup'ta ilerleme çubuğu / yüzde — basıldığı anında belli olur |
| Tam otomatik katman | `vdownloaders.com` / `ilide.info` orijinal sayfaları hiç görünmez |
| Ana aç/kapa | Popup üstünden eklentiyi aç/kapat |
| Siteye entegre buton | Scribd'in yerel ikonu + **#098647** yeşili, tüm indirme alanlarını değiştirir |
| Temiz sayfa | Split-dropdown combobox ve nav tanıtım butonu kaldırılır |
| Linkten indirme | Popup'a Scribd bağlantısı yapıştır, **İndir**'e bas |
| Her zaman PDF | Kaynak zaten PDF; sahte format dönüşümü yok |
| 8 dil | İngilizce, Türkçe, Almanca, İspanyolca, Fransızca, İtalyanca, Portekizce, Rusça |
| Cihaz dili | Otomatik algılanır; desteklenmeyen → İngilizce; popup'tan değiştirilebilir |
| Sabit marka başlığı | Scribd Download + yerel tagline, sürüm rozeti, canlı durum göstergesi; tüm arayüzde Lucide ikonlar |
| Otomatik güncelleme | 12 saatte bir GitHub kontrolü, yerel host ile sessiz kurulum + yeniden yükleme; bildirim/rozet yok |
| Yüzen buton | Buton bulunamazsa sağ altta yeşil yüzen buton çıkar |

## 📥 İndir (en son sürüm)

[Releases](https://github.com/tarikelertarnak/Scribd-Download/releases/latest) sayfasından tarayıcınıza uygun ZIP'i alın:

- `Scribd-Download-v3.1.3-chrome.zip` → Chrome / Edge / Brave
- `Scribd-Download-v3.1.3-firefox.zip` → Firefox

## 🛠️ Kurulum

**Chrome / Edge / Brave**
1. Chrome ZIP'ini indirip çıkarın.
2. `chrome://extensions/` → **Geliştirici Modu**'nu açın.
3. **Paketlenmemiş öğe yükle** → klasörü seçin.

**Firefox**
1. Firefox ZIP'ini indirip çıkarın.
2. `about:debugging#/runtime/this-firefox`.
3. **Geçici Eklenti Yükle** → `manifest.json` seçin.

## 📖 Nasıl kullanılır

1. Bir Scribd belgesi açın (örn. `https://www.scribd.com/document/830424620/The-Official-Pokemon-Handbook-Deluxe-Edition-Maria-S-Barbo`).
2. Başlığın yanındaki yeşil **İndir** butonuna tıklayın (yoksa sağ alttaki yüzen butonu kullanın).
3. İlerlemeyi izleyin; PDF adını Kaydet / katman penceresinde onaylayın.

**Linkten:** popup → URL yapıştır → **İndir**.

## 📁 Dosya yapısı

```
Scribd-Download/
├── .github/workflows/release.yml   # tag ile Chrome + Firefox ZIP derleme
├── icons/                          # 16/32/48/128 px ikonlar
├── libs/i18n.js                    # 8 dil sözlüğü + resolve()
├── engines/backup/                 # Script PDF offscreen üretici
├── background.js                   # güncelleme, motor yönlendirme, PDF indirici
├── content.js                      # site buton değiştirme, ilerleme geri bildirimi
├── pipeline.js                     # Scribd Download for Web katmanı + dosya adı penceresi
├── manifest.json                   # MV3, Chrome + Firefox
├── overlay.css                     # overlay styles
├── popup.html · popup.css · popup.js # CSP-safe popup UI, Lucide icons, progress, settings & language selector
├── README.md (EN) · README.tr.md · README.de.md
├── ARCHITECTURE.md · CHANGELOG.md · CONTRIBUTING.md · FAQ.md
├── SECURITY.md · SUPPORT.md · TESTING.md · CODE_OF_CONDUCT.md
```

## 🌐 Dil seçici

Popup cihaz dilinizde açılır. Seçicide **Cihaz dili** ilk sırada (seçili), ardından İngilizce / Türkçe / Almanca ve diğer desteklenen diller gelir. Tercihiniz saklanır.

---

Geliştiren: **Tarık Eler** — [github.com/tarikelertarnak/Scribd-Download](https://github.com/tarikelertarnak/Scribd-Download)
