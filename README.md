<div align="center">

# ⚡ Scribd Download

**v3.1.3** · Chrome & Firefox extension · 8 languages

<img src="https://flagcdn.com/w20/gb.png" alt="EN" width="20" /> [English](README.md) · <img src="https://flagcdn.com/w20/tr.png" alt="TR" width="20" /> [Türkçe](README.tr.md) · <img src="https://flagcdn.com/w20/de.png" alt="DE" width="20" /> [Deutsch](README.de.md)

[![Version](https://img.shields.io/badge/version-3.1.3-098647?style=flat-square)](https://github.com/tarikelertarnak/Scribd-Download/releases/latest)
[![License](https://img.shields.io/badge/license-MIT-blue?style=flat-square)](LICENSE)
[![Developed by](https://img.shields.io/badge/developed%20by-tarikelertarnak-181717?style=flat-square&logo=github)](https://github.com/tarikelertarnak)

</div>

---

## 🧠 About

**Scribd Download** is a browser extension that detects Scribd documents and starts a high-quality PDF download with a single click. It replaces every "Download" surface on the page with our own **brand-green (#098647)** button using Scribd's native download icon — the grouped split-dropdown / combobox and the "Download free for 30 days" navigation promo are removed. The popup header is a fixed **Scribd Download** brand bar with a localized tagline, version badge and live status chip; the legacy engine name appears only in the engine selector.

Two PDF engines, both asking for the filename before saving:

| Engine | How it works |
|---|---|
| **Script PDF** (default) | Offscreen renderer builds the PDF directly from the Scribd page data; live progress on the button and in the popup; Save dialog opens when ready |
| **Scribd Download for Web** | Fully automated in-extension overlay over the classic web downloader; editable filename dialog, no intermediate sites shown |

- 🌐 **8 languages** with automatic device-language detection (EN / TR / DE first in the selector).
- 🧩 **Chrome + Firefox** packages from GitHub Releases.
- 🔄 **Zero-touch auto-update** via native host + GitHub Releases API (12 h check, silent install, no notifications or badge).
- ⚡ **Lightweight**: no heavy PDF libraries injected into the Scribd page — the page stays fast.

Developed by **Tarık Eler** ([@tarikelertarnak](https://github.com/tarikelertarnak)).

## ✨ Features

| Feature | Detail |
|---|---|
| Two Scribd PDF engines | Switch between **Script PDF** and **Scribd Download for Web** in popup → *Extension settings* |
| Filename prompt in both engines | Choose the PDF name before the file is saved |
| Live download progress | Visible progress bar / percentage on the page button and in the popup — no more silent clicks |
| Fully automated overlay | Original `vdownloaders.com` / `ilide.info` pages never shown — our own overlay runs the whole flow |
| Master switch | Turn the extension on/off from the top of the popup |
| Site-integrated button | Scribd's native download icon + **#098647** green, replaces all download elements |
| Clean page | Split-dropdown combobox and nav "Download free for 30 days" promo removed |
| Link download | Paste any Scribd document link in the popup and press **Download** |
| Always PDF | Source is already PDF; no fake format conversion |
| 8 languages | English, Türkçe, Deutsch, Español, Français, Italiano, Português, Русский |
| Device language | Auto-detected; unsupported → English; change anytime in the popup |
| Fixed brand header | Scribd Download + localized tagline, version badge, live status chip; Lucide icons throughout |
| Auto-update | 12 h GitHub check, native-host silent install + reload, no notifications or badge |
| Floating fallback | If no button is found, a green floating button appears bottom-right |

## 📥 Download (latest)

Get the ZIP for your browser from [Releases](https://github.com/tarikelertarnak/Scribd-Download/releases/latest):

- `Scribd-Download-v3.1.3-chrome.zip` → Chrome / Edge / Brave
- `Scribd-Download-v3.1.3-firefox.zip` → Firefox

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
3. Watch the live progress; confirm the PDF filename in the Save / overlay dialog.

**From a link:** open the popup → paste the URL → **Download**.

## 📁 Project structure

```
Scribd-Download/
├── .github/workflows/release.yml   # tag-triggered Chrome + Firefox ZIP build
├── icons/                          # 16/28/32/48/128/256 px Scribd rebrand extension icons
├── libs/i18n.js                    # 8-language dictionary + resolve()
├── engines/backup/                 # Script PDF offscreen renderer
├── background.js                   # update manager, engine dispatch, PDF downloader
├── content.js                      # site button replacement, progress feedback
├── pipeline.js                     # Scribd Download for Web overlay + filename dialog
├── manifest.json                   # MV3, Chrome + Firefox
├── overlay.css                     # overlay styles
├── popup.html · popup.css · popup.js # CSP-safe popup UI, progress, settings & language selector
├── README.md                       # this file (EN default)
├── README.tr.md                    # Türkçe
├── README.de.md                    # Deutsch
├── ARCHITECTURE.md · CHANGELOG.md · CONTRIBUTING.md · FAQ.md
├── SECURITY.md · SUPPORT.md · TESTING.md · CODE_OF_CONDUCT.md
```

## 🌐 Language selector

The popup opens in your device language. The selector lists **Device language** first (pre-selected), then English / Türkçe / Deutsch and the remaining supported languages. Your choice is saved.

---

Developed by **Tarık Eler** — [github.com/tarikelertarnak/Scribd-Download](https://github.com/tarikelertarnak/Scribd-Download)
