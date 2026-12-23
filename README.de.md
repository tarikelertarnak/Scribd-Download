<div align="center">

# ⚡ Scribd Download

**v3.1.3** · Chrome & Firefox Erweiterung · 8 Sprachen

<img src="https://flagcdn.com/w20/gb.png" alt="EN" width="20" /> [English](README.md) · <img src="https://flagcdn.com/w20/tr.png" alt="TR" width="20" /> [Türkçe](README.tr.md) · <img src="https://flagcdn.com/w20/de.png" alt="DE" width="20" /> [Deutsch](README.de.md)

[![Version](https://img.shields.io/badge/version-3.1.3-098647?style=flat-square)](https://github.com/tarikelertarnak/Scribd-Download/releases/latest)
[![Entwickelt von](https://img.shields.io/badge/developed%20by-tarikelertarnak-181717?style=flat-square&logo=github)](https://github.com/tarikelertarnak)

</div>

---

## 🧠 Über

**Scribd Download** ist eine Browser-Erweiterung, die Scribd-Dokumente mit einem Klick als PDF in hoher Qualität herunterlädt. Sie ersetzt **jede** "Download"-Fläche auf der Seite durch unseren **markengrünen (#098647)** Button mit Scribd's eigenem Download-Icon — das gruppierte Split-Dropdown-Kombinationsfeld und der "Download free for 30 days"-Werbebutton in der Navigation werden entfernt.

Zwei PDF-Motoren, beide fragen vor dem Speichern nach dem Dateinamen:

| Motor | Funktionsweise |
|---|---|
| **Script PDF** (Standard) | Offscreen-Renderer erzeugt das PDF direkt aus den Scribd-Seitendaten; live Fortschritt am Button und im Popup; Speicher-Dialog öffnet sich, sobald es fertig ist |
| **Scribd Download for Web** | Vollautomatische Overlay-Ebene über dem klassischen Web-Downloader; editierbarer Dateinamen-Dialog, keine Zwischenseiten sichtbar |

- 🌐 **8 Sprachen** mit automatischer Gerätespracherkennung (EN / TR / DE zuerst im Auswahlfeld).
- 🧩 **Chrome + Firefox**-Pakete über GitHub Releases.
- 🔄 **Berührungsloses Auto-Update** über nativen Host + GitHub Releases API (12-Stunden-Prüfung, stille Installation + Neuladen, ohne Benachrichtigung oder Abzeichen).
- ⚡ **Leichtgewichtig**: keine schweren PDF-Bibliotheken in die Scribd-Seite injiziert.

Entwickelt von **Tarık Eler** ([@tarikelertarnak](https://github.com/tarikelertarnak)).

## ✨ Funktionen

| Funktion | Detail |
|---|---|
| Zwei Scribd-PDF-Motoren | Wechsel zwischen **Script PDF** und **Scribd Download for Web** im Popup → *Erweiterungseinstellungen* |
| Dateiname-Abfrage in beiden Motoren | PDF-Name vor dem Speichern festlegen |
| Live-Download-Fortschritt | Fortschrittsbalken / Prozent am Seiten-Button und im Popup — kein stiller Klick mehr |
| Vollautomatische Overlay | Originalseiten `vdownloaders.com` / `ilide.info` nie sichtbar — ganzer Ablauf in eigener Ebene |
| Haupt-Schalter | Erweiterung oben im Popup ein/aus |
| Integrierter Button | Scribd's natives Icon + **#098647** Grün, ersetzt alle Download-Elemente |
| Saubere Seite | Split-Dropdown-Kombinationsfeld und Nav-Werbebutton entfernt |
| Download per Link | Scribd-Link im Popup einfügen und **Herunterladen** drücken |
| Immer PDF | Quelle ist bereits PDF; keine vorgebliche Format-Konvertierung |
| 8 Sprachen | Englisch, Türkisch, Deutsch, Spanisch, Französisch, Italienisch, Portugiesisch, Russisch |
| Gerätesprache | Automatisch erkannt; nicht unterstützt → Englisch; jederzeit im Popup änderbar |
| Feste Markenleiste | Scribd Download + lokalisierter Tagline, Versionsabzeichen, Live-Status; Lucide-Icons im gesamten Popup |
| Auto-Update | 12 h GitHub-Prüfung, stille Installation + Neuladen, ohne Benachrichtigung oder Abzeichen |
| Schwebender Button | Falls kein Button gefunden wird, erscheint unten rechts ein grüner Button |

## 📥 Download (neueste Version)

ZIP für Ihren Browser von [Releases](https://github.com/tarikelertarnak/Scribd-Download/releases/latest):

- `Scribd-Download-v3.1.3-chrome.zip` → Chrome / Edge / Brave
- `Scribd-Download-v3.1.3-firefox.zip` → Firefox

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
3. Fortschritt beobachten; PDF-Dateinamen im Speicher-/Overlay-Dialog bestätigen.

**Per Link:** Popup → URL einfügen → **Herunterladen**.

## 📁 Projektstruktur

```
Scribd-Download/
├── .github/workflows/release.yml   # Tag-getriggerter Chrome + Firefox ZIP-Bau
├── icons/                          # 16/32/48/128 px Icons
├── libs/i18n.js                    # 8-Sprachen-Wörterbuch + resolve()
├── engines/backup/                 # Script PDF Offscreen-Renderer
├── background.js                   # Update-Manager, Motor-Dispatch, PDF-Downloader
├── content.js                      # Site-Button-Ersetzung, Fortschritts-Feedback
├── pipeline.js                     # Scribd Download for Web Overlay & Dateinamen-Dialog
├── manifest.json                   # MV3, Chrome + Firefox
├── overlay.css                     # overlay styles
├── popup.html · popup.css · popup.js # CSP-safe popup UI, Lucide icons, progress, settings & language selector
├── README.md (EN) · README.tr.md · README.de.md
├── ARCHITECTURE.md · CHANGELOG.md · CONTRIBUTING.md · FAQ.md
├── SECURITY.md · SUPPORT.md · TESTING.md · CODE_OF_CONDUCT.md
```

## 🌐 Sprachauswahl

Das Popup öffnet in Ihrer Gerätesprache. Die Auswahl zeigt **Gerätesprache** zuerst (vorausgewählt), dann **English / Türkçe / Deutsch** und die übrigen unterstützten Sprachen. Ihre Wahl wird gespeichert.

---

Entwickelt von **Tarık Eler** — [github.com/tarikelertarnak/Scribd-Download](https://github.com/tarikelertarnak/Scribd-Download)