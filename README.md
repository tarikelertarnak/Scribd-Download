<div align="center">

# ⚡ Scribd Download

**v2.1.0** · Chrome & Firefox extension · 8 languages

<img src="https://flagcdn.com/w20/gb.png" alt="EN" width="20" /> [English](README.md) · <img src="https://flagcdn.com/w20/tr.png" alt="TR" width="20" /> [Türkçe](README.tr.md) · <img src="https://flagcdn.com/w20/de.png" alt="DE" width="20" /> [Deutsch](README.de.md)

[![Version](https://img.shields.io/badge/version-2.1.0-098647?style=flat-square)](https://github.com/tarikelertarnak/Scribd-Download/releases/latest)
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
├── background.js                   # update manager, external downloader, autopilot
├── content.js                      # site button replacement, download surfaces
├── manifest.json                   # MV3, Chrome + Firefox
├── overlay.css                     # overlay styles
├── popup.html                      # popup UI + language selector
├── README.md                       # this file (EN default)
├── README.tr.md                    # Türkçe
├── README.de.md                    # Deutsch
├── ARCHITECTURE.md · CHANGELOG.md · CONTRIBUTING.md · FAQ.md
├── SECURITY.md · SUPPORT.md · TESTING.md · CODE_OF_CONDUCT.md
```

## 🌐 Language selector

The popup opens in your device language. The selector lists **English / Türkçe / Deutsch** first, then your device language (pre-selected), then the remaining supported languages. Your choice is saved.

## 📫 Social

| Platform | Link |
|---|---|
| GitHub | [tarikelertarnak](https://github.com/tarikelertarnak) |
| Instagram | [tarikeler_tarnak](https://www.instagram.com/tarikeler_tarnak/) |
| LinkedIn | [Tarık Eler](https://www.linkedin.com/in/tar%C4%B1k-eler-238698394/) |
| YouTube | [TARIKELER-TARNAK](https://www.youtube.com/channel/UCuyBHNFeTvBkZryFRfk4CQg) |
| Discord | [Tarnak](https://discord.gg/Fp8WbUw4KB) |
| E-mail | [tarikelertarnak@gmail.com](mailto:tarikelertarnak@gmail.com) |

<div align="center">

<a href="https://github.com/tarikelertarnak"><img src="https://img.shields.io/badge/GitHub-tarikelertarnak-181717?style=for-the-badge&logo=github&logoColor=white" /></a>
<a href="https://www.instagram.com/tarikeler_tarnak/"><img src="https://img.shields.io/badge/Instagram-tarikeler__tarnak-E4405F?style=for-the-badge&logo=instagram&logoColor=white" /></a>
<a href="https://www.youtube.com/channel/UCuyBHNFeTvBkZryFRfk4CQg"><img src="https://img.shields.io/badge/YouTube-TARIKELER--TARNAK-FF0000?style=for-the-badge&logo=youtube&logoColor=white" /></a>
<a href="https://discord.gg/Fp8WbUw4KB"><img src="https://img.shields.io/badge/Discord-Grup-5865F2?style=for-the-badge&logo=discord&logoColor=white" /></a>
<a href="mailto:tarikelertarnak@gmail.com"><img src="https://img.shields.io/badge/Email-tarikelertarnak%40gmail.com-D14836?style=for-the-badge&logo=gmail&logoColor=white" /></a>

</div>

## 📊 GitHub stats

<p align="center">
  <img src="https://github-readme-stats.vercel.app/api?username=tarikelertarnak&show_icons=true&theme=radical&hide_border=true" height="170" />
  <img src="https://github-readme-stats.vercel.app/api/top-langs/?username=tarikelertarnak&layout=compact&theme=radical&hide_border=true" height="170" />
</p>

---

<div align="center">

*⚡ Tarık Eler — always open to collaboration, ideas and open-source contributions.*

*Legal: for educational use only. Respect copyright.*

</div>
