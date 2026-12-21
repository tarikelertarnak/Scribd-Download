<div align="center">

# ⚡ Scribd Download

**v2.1.1** · Chrome & Firefox extension · 8 languages

<img src="https://flagcdn.com/w20/gb.png" alt="EN" width="20" /> [English](README.md) · <img src="https://flagcdn.com/w20/tr.png" alt="TR" width="20" /> [Türkçe](README.tr.md) · <img src="https://flagcdn.com/w20/de.png" alt="DE" width="20" /> [Deutsch](README.de.md)

[![Version](https://img.shields.io/badge/version-2.1.1-098647?style=flat-square)](https://github.com/tarikelertarnak/Scribd-Download/releases/latest)
[![License](https://img.shields.io/badge/license-MIT-blue?style=flat-square)](LICENSE)
[![Developed by](https://img.shields.io/badge/developed%20by-tarikelertarnak-181717?style=flat-square&logo=github)](https://github.com/tarikelertarnak)

</div>

---

## 🧠 About

**Scribd Download** is a browser extension that detects Scribd documents and starts a high-quality download with a single click. It replaces every "Download" surface on the page with our own **brand-green (#098647)** button using Scribd's native download icon — the grouped split-dropdown / combobox and the "Download free for 30 days" navigation promo are removed.

- 🌐 **8 languages** with automatic device-language detection (EN / TR / DE first in the selector).
- 🧩 **Chrome + Firefox** packages from GitHub Releases.
- 🔄 **Auto-update tracking** via GitHub Releases API (12 h alarm, badge + notification).
- ⚡ **Lightweight**: no heavy PDF libraries injected — the page stays fast.

Developed by **Tarık Eler** ([@tarikelertarnak](https://github.com/tarikelertarnak)).

## ✨ Features

| Feature | Detail |
|---|---|
| Fully automated overlay | Original `vdownloaders.com` / `ilide.info` pages never shown — our own overlay runs the whole flow |
| Editable filename | Set the PDF name in the "PDF İndir" dialog before the download starts |
| Master switch | Turn the extension on/off from the top of the popup; "Show original sites" for raw pages |
| Site-integrated button | Scribd's native download icon + **#098647** green, replaces all download elements |
| Clean page | Split-dropdown combobox and nav "Download free for 30 days" promo removed |
| Link download | Paste any Scribd document link in the popup and press **Download** |
| 8 languages | English, Türkçe, Deutsch, Español, Français, Italiano, Português, Русский |
| Device language | Auto-detected; unsupported → English; change anytime in the popup |
| Paid button | Hidden by default; enable in popup → *Extension settings* |
| Auto-update | 12 h GitHub check, badge + notification, browser-matched ZIP download |
| Lightweight | No html2canvas / jsPDF injected — no "slowing your browser" warning |
| Floating fallback | If no button is found, a green floating button appears bottom-right |

## 📥 Download (latest)

Get the ZIP for your browser from [Releases](https://github.com/tarikelertarnak/Scribd-Download/releases/latest):

- `Scribd-Download-vX-chrome.zip` → Chrome / Edge / Brave
- `Scribd-Download-vX-firefox.zip` → Firefox

## 🛠️ Installation

**Chrome / Edge / Brave**
1. Download and extract the Chrome ZIP.
2. Open `chrome://extensions/` and enable **Developer mode**.
3. **Load unpacked** → select the extracted folder.

**Firefox**
1. Download and extract the Firefox ZIP.
2. Open `about:debugging#/runtime/this-firefox`.
3. **Load Temporary Add-on** → select `manifest.json` in the folder.

## 📖 How to use

1. Open a Scribd document (e.g. `https://www.scribd.com/document/830424620/The-Official-Pokemon-Handbook-Deluxe-Edition-Maria-S-Barbo`).
2. Click the green **Download** button next to the title (or the floating one bottom-right).
3. The download page opens and the file is prepared automatically.

**From a link:** open the popup → paste the URL → **Download**.

**Bring back the paid button:** popup → *Extension settings* → *Show Paid Download button*.

## 📁 Project structure

```
Scribd-Download/
├── .github/workflows/release.yml   # tag-triggered Chrome + Firefox ZIP build
├── icons/                          # 16/32/48/128 px extension icons
├── libs/i18n.js                    # 8-language dictionary + resolve()
├── background.js                   # update manager, PDF downloader
├── content.js                      # site button replacement, download surfaces
├── pipeline.js                     # automated overlay pipeline & filename dialog
├── manifest.json                   # MV3, Chrome + Firefox
├── overlay.css                     # overlay styles
├── popup.html · popup.css · popup.js # CSP-safe popup UI, settings & language selector
├── README.md                       # this file (EN default)
├── README.tr.md                    # Türkçe
├── README.de.md                    # Deutsch
├── ARCHITECTURE.md · CHANGELOG.md · CONTRIBUTING.md · FAQ.md
├── SECURITY.md · SUPPORT.md · TESTING.md · CODE_OF_CONDUCT.md
```

## 🌐 Language selector

The popup opens in your device language. The selector lists **English / Türkçe / Deutsch** first, then your device language (pre-selected), then the remaining supported languages. Your choice is saved.

---

Developed by **Tarık Eler** — [github.com/tarikelertarnak/Scribd-Download](https://github.com/tarikelertarnak/Scribd-Download)
