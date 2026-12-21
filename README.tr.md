<div align="center">

# ⚡ Scribd Download

**v2.1.0** · Chrome & Firefox eklentisi · 8 dil

<img src="https://flagcdn.com/w20/gb.png" alt="EN" width="20" /> [English](README.md) · <img src="https://flagcdn.com/w20/tr.png" alt="TR" width="20" /> [Türkçe](README.tr.md) · <img src="https://flagcdn.com/w20/de.png" alt="DE" width="20" /> [Deutsch](README.de.md)

[![Sürüm](https://img.shields.io/badge/version-2.1.0-098647?style=flat-square)](https://github.com/tarikelertarnak/Scribd-Download/releases/latest)
[![Geliştiren](https://img.shields.io/badge/developed%20by-tarikelertarnak-181717?style=flat-square&logo=github)](https://github.com/tarikelertarnak)

</div>

---

## 🧠 Hakkında

**Scribd Download**, Scribd belgelerini tek tıkla yüksek kalitede indirmenizi sağlayan tarayıcı eklentisidir. Sayfadaki **her** "Download" alanını Scribd'in kendi indirme ikonuyla birlikte **marka yeşili (#098647)** butonumuzla değiştirir; gruplu açılır combobox ve nav'daki "Download free for 30 days" tanıtım butonu kaldırılır.

- 🌐 **8 dil**, cihaz dili otomatik algılanır (seçicide EN / TR / DE ilk sırada).
- 🧩 **Chrome + Firefox** paketleri GitHub Releases üzerinden.
- 🔄 **Otomatik güncelleme takibi** (12 saatlik alarm, rozet + bildirim).
- ⚡ **Hafif**: sayfaya ağır PDF kütüphaneleri enjekte edilmez — "tarayıcıyı yavaşlatıyor" uyarısı yok.

Geliştiren: **Tarık Eler** ([@tarikelertarnak](https://github.com/tarikelertarnak)).

## ✨ Özellikler

| Özellik | Ayrıntı |
|---|---|
| Tam otomatik katman | `vdownloaders.com` / `ilide.info` orijinal sayfaları hiç görünmez — tüm akış kendi katmanımızda |
| Düzenlenebilir dosya adı | İndirme başlamadan "PDF İndir" penceresinde PDF adını belirle |
| Ana aç/kapa | Popup üstünden eklentiyi aç/kapat; orijinal siteyi görmek için ayrı ayar |
| Siteye entegre buton | Scribd'in yerel ikonu + **#098647** yeşili, tüm indirme alanlarını değiştirir |
| Temiz sayfa | Split-dropdown combobox ve nav tanıtım butonu kaldırılır |
| Linkten indirme | Popup'a Scribd bağlantısı yapıştır, **İndir**'e bas |
| 8 dil | İngilizce, Türkçe, Almanca, İspanyolca, Fransızca, İtalyanca, Portekizce, Rusça |
| Cihaz dili | Otomatik algılanır; desteklenmeyen → İngilizce; popup'tan değiştirilebilir |
| Paralı buton | Varsayılan gizli; *Eklenti ayarları*'ndan açılır |
| Otomatik güncelleme | 12 saatte bir GitHub kontrolü, rozet + bildirim, tarayıcıya uygun ZIP |
| Hafif | html2canvas / jsPDF enjekte edilmez |
| Yüzen buton | Buton bulunamazsa sağ altta yeşil yüzen buton çıkar |

## 📥 İndir (en son sürüm)

[Releases](https://github.com/tarikelertarnak/Scribd-Download/releases/latest) sayfasından tarayıcınıza uygun ZIP'i alın:

- `Scribd-Download-vX-chrome.zip` → Chrome / Edge / Brave
- `Scribd-Download-vX-firefox.zip` → Firefox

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
3. İndirme sayfası açılır, dosya otomatik hazırlanır.

**Linkten:** popup → URL yapıştır → **İndir**.

**Paralı butonu geri getirme:** popup → *Eklenti ayarları* → *Paralı İndir butonunu göster*.

## 📁 Dosya yapısı

```
Scribd-Download/
├── .github/workflows/release.yml   # tag ile Chrome + Firefox ZIP derleme
├── icons/                          # 16/32/48/128 px ikonlar
├── libs/i18n.js                    # 8 dil sözlüğü + resolve()
├── background.js                   # güncelleme, indirici, autopilot
├── content.js                      # site buton değiştirme, download alanları
├── manifest.json                   # MV3, Chrome + Firefox
├── overlay.css · popup.html
├── README.md (EN) · README.tr.md · README.de.md
├── ARCHITECTURE.md · CHANGELOG.md · CONTRIBUTING.md · FAQ.md
├── SECURITY.md · SUPPORT.md · TESTING.md · CODE_OF_CONDUCT.md
```

## 🌐 Dil seçici

Popup cihaz dilinizde açılır. Seçicide **İngilizce / Türkçe / Almanca** ilk sırada, ardından cihaz dili (seçili) ve diğer desteklenen diller gelir. Tercihiniz saklanır.

## 📫 Sosyal

| Platform | Bağlantı |
|---|---|
| GitHub | [tarikelertarnak](https://github.com/tarikelertarnak) |
| Instagram | [tarikeler_tarnak](https://www.instagram.com/tarikeler_tarnak/) |
| LinkedIn | [Tarık Eler](https://www.linkedin.com/in/tar%C4%B1k-eler-238698394/) |
| YouTube | [TARIKELER-TARNAK](https://www.youtube.com/channel/UCuyBHNFeTvBkZryFRfk4CQg) |
| Discord | [Tarnak](https://discord.gg/Fp8WbUw4KB) |
| E-posta | [tarikelertarnak@gmail.com](mailto:tarikelertarnak@gmail.com) |

<p align="center">
  <img src="https://github-readme-stats.vercel.app/api?username=tarikelertarnak&show_icons=true&theme=radical&hide_border=true" height="170" />
  <img src="https://github-readme-stats.vercel.app/api/top-langs/?username=tarikelertarnak&layout=compact&theme=radical&hide_border=true" height="170" />
</p>

---

<div align="center">

*⚡ Tarık Eler — iş birliğine, fikirlere ve açık kaynak katkılarına her zaman açık.*

*Yasal: yalnızca eğitim amaçlıdır. Telif haklarına saygı duyun.*

</div>
