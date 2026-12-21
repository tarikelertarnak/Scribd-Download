<div align="center">

# ⚡ Scribd Download

**v2.1.0** · Chrome & Firefox Erweiterung · 8 Sprachen

<img src="https://flagcdn.com/w20/gb.png" alt="EN" width="20" /> [English](README.md) · <img src="https://flagcdn.com/w20/tr.png" alt="TR" width="20" /> [Türkçe](README.tr.md) · <img src="https://flagcdn.com/w20/de.png" alt="DE" width="20" /> [Deutsch](README.de.md)

[![Version](https://img.shields.io/badge/version-2.1.0-098647?style=flat-square)](https://github.com/tarikelertarnak/Scribd-Download/releases/latest)
[![Entwickelt von](https://img.shields.io/badge/developed%20by-tarikelertarnak-181717?style=flat-square&logo=github)](https://github.com/tarikelertarnak)

</div>

---

## 🧠 Über

**Scribd Download** ist eine Browser-Erweiterung, die Scribd-Dokumente mit einem Klick in hoher Qualität herunterlädt. Sie ersetzt **jede** "Download"-Fläche auf der Seite durch unseren **markengrünen (#098647)** Button mit Scribd's eigenem Download-Icon — das gruppierte Split-Dropdown-Kombinationsfeld und der "Download free for 30 days"-Werbebutton in der Navigation werden entfernt.

- 🌐 **8 Sprachen** mit automatischer Gerätespracherkennung (EN / TR / DE zuerst im Auswahlfeld).
- 🧩 **Chrome + Firefox**-Pakete über GitHub Releases.
- 🔄 **Auto-Update-Tracking** (12-Stunden-Alarm, Abzeichen + Benachrichtigung).
- ⚡ **Leichtgewichtig**: keine schweren PDF-Bibliotheken injiziert — keine "verlangsamt Ihren Browser"-Warnung.

Entwickelt von **Tarık Eler** ([@tarikelertarnak](https://github.com/tarikelertarnak)).

## ✨ Funktionen

| Funktion | Detail |
|---|---|
| Vollautomatische Overlay | Originalseiten `vdownloaders.com` / `ilide.info` nie sichtbar — ganzer Ablauf in eigener Ebene |
| Bearbeitbarer Dateiname | PDF-Namen vor dem Download im Dialog "PDF İndir" festlegen |
| Haupt-Schalter | Erweiterung oben im Popup ein/aus; separate Option für Originalseiten |
| Integrierter Button | Scribd's natives Icon + **#098647** Grün, ersetzt alle Download-Elemente |
| Saubere Seite | Split-Dropdown-Kombinationsfeld und Nav-Werbebutton entfernt |
| Download per Link | Scribd-Link im Popup einfügen und **Herunterladen** drücken |
| 8 Sprachen | Englisch, Türkisch, Deutsch, Spanisch, Französisch, Italienisch, Portugiesisch, Russisch |
| Gerätesprache | Automatisch erkannt; nicht unterstützt → Englisch; jederzeit änderbar |
| Kostenpflichtiger Button | Standardmäßig ausgeblendet; in *Erweiterungseinstellungen* aktivierbar |
| Auto-Update | 12 h GitHub-Prüfung, Abzeichen + Benachrichtigung, passendes ZIP |
| Leicht | Kein html2canvas / jsPDF injiziert |
| Schwebender Button | Falls kein Button gefunden wird, erscheint unten rechts ein grüner Button |

## 📥 Download (neueste Version)

ZIP für Ihren Browser von [Releases](https://github.com/tarikelertarnak/Scribd-Download/releases/latest):

- `Scribd-Download-vX-chrome.zip` → Chrome / Edge / Brave
- `Scribd-Download-vX-firefox.zip` → Firefox

## 🛠️ Installation

**Chrome / Edge / Brave**
1. Chrome-ZIP herunterladen und entpacken.
2. `chrome://extensions/` öffnen und **Entwicklermodus** aktivieren.
3. **Entpackte Erweiterung laden** → Ordner auswählen.

**Firefox**
1. Firefox-ZIP herunterladen und entpacken.
2. `about:debugging#/runtime/this-firefox` öffnen.
3. **Temporäres Add-on laden** → `manifest.json` auswählen.

## 📖 Anwendung

1. Scribd-Dokument öffnen (z. B. `https://www.scribd.com/document/830424620/The-Official-Pokemon-Handbook-Deluxe-Edition-Maria-S-Barbo`).
2. Grünen **Herunterladen**-Button neben dem Titel klicken (sonst schwebenden Button unten rechts).
3. Download-Seite öffnet sich, Datei wird automatisch vorbereitet.

**Per Link:** Popup → URL einfügen → **Herunterladen**.

**Kostenpflichtigen Button zurückholen:** Popup → *Erweiterungseinstellungen* → *Kostenpflichtigen Download anzeigen*.

## 📁 Projektstruktur

```
Scribd-Download/
├── .github/workflows/release.yml   # Tag-getriggerter Chrome + Firefox ZIP-Bau
├── icons/                          # 16/32/48/128 px Icons
├── libs/i18n.js                    # 8-Sprachen-Wörterbuch + resolve()
├── background.js                   # Update-Manager, Downloader, Autopilot
├── content.js                      # Site-Button-Ersetzung, Download-Flächen
├── manifest.json                   # MV3, Chrome + Firefox
├── overlay.css · popup.html
├── README.md (EN) · README.tr.md · README.de.md
├── ARCHITECTURE.md · CHANGELOG.md · CONTRIBUTING.md · FAQ.md
├── SECURITY.md · SUPPORT.md · TESTING.md · CODE_OF_CONDUCT.md
```

## 🌐 Sprachauswahl

Das Popup öffnet in Ihrer Gerätesprache. Die Auswahl zeigt **English / Türkçe / Deutsch** zuerst, dann Ihre Gerätesprache (vorausgewählt) und die übrigen unterstützten Sprachen. Ihre Wahl wird gespeichert.

## 📫 Sozial

| Plattform | Link |
|---|---|
| GitHub | [tarikelertarnak](https://github.com/tarikelertarnak) |
| Instagram | [tarikeler_tarnak](https://www.instagram.com/tarikeler_tarnak/) |
| LinkedIn | [Tarık Eler](https://www.linkedin.com/in/tar%C4%B1k-eler-238698394/) |
| YouTube | [TARIKELER-TARNAK](https://www.youtube.com/channel/UCuyBHNFeTvBkZryFRfk4CQg) |
| Discord | [Tarnak](https://discord.gg/Fp8WbUw4KB) |
| E-Mail | [tarikelertarnak@gmail.com](mailto:tarikelertarnak@gmail.com) |

<p align="center">
  <img src="https://github-readme-stats.vercel.app/api?username=tarikelertarnak&show_icons=true&theme=radical&hide_border=true" height="170" />
  <img src="https://github-readme-stats.vercel.app/api/top-langs/?username=tarikelertarnak&layout=compact&theme=radical&hide_border=true" height="170" />
</p>

---

<div align="center">

*⚡ Tarık Eler — immer offen für Zusammenarbeit, Ideen und Open-Source-Beiträge.*

*Rechtliches: nur zu Bildungszwecken. Urheberrechte respektieren.*

</div>
