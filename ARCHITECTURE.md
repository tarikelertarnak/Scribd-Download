# Architecture — Scribd-Download

## Overview

MV3 browser extension for Chrome and Firefox. Two Scribd PDF engines, one shared popup/content/background shell, one localization library.

## Runtime layers

| File | Role |
|---|---|
| `manifest.json` | MV3 manifest. Chrome: `background.service_worker`. Firefox: same files via `background.scripts` (generated in `release.yml`). Content script on `*.scribd.com` only |
| `content.js` | Replaces every download surface on the Scribd page with our green button; `Interface.execute(btn)` shows immediate localized "preparing/working/rendering %N/done/failed" state; `watchProgress()` polls `engine_status` every 500 ms and restores the button on `complete`/`failed` (10 min failsafe) |
| `background.js` | Update manager (12 h alarm, native host), `runDownloadEngine()` single entry point (`default` = Script PDF, `legacy` = Scribd Download for Web, honors `pipelineEnabled`), `safePdfName()`, `engine_status` relay, PDF save (`saveAs: true`) |
| `engines/backup/` | Script PDF engine: `content.js` prepares the job from page data, `builder.js` builds the PDF in an offscreen document, `background.js` handles `save-pdf` via `chrome.downloads` |
| `pipeline.js` | Scribd Download for Web engine: in-extension overlay over the classic web downloader, filename dialog, minimize/drag handle |
| `libs/i18n.js` | 8-language dictionary, `I18n.resolve()` device-language detection, `I18n.t()` safe getter with EN fallback |
| `popup.html` / `popup.css` / `popup.js` | Popup UI: engine selector, live progress bar, link download, update controls, language selector |

## Data flow

### Script PDF (default engine)
1. User clicks the green button (page or popup) → filename prompt uses the document's clean title.
2. `background.js` finds the Scribd frame, asks `engines/backup/content.js` to `prepare-job`, sets `job.filename = safePdfName(docName)`.
3. `startJob()` runs the offscreen builder; it reports progress via `engine_status` (`rendering %N` → `assembling` → `saving`).
4. `chrome.downloads.download({ saveAs: true })` opens the Save dialog with the chosen name.

### Scribd Download for Web (legacy engine)
1. `background.js` opens `scribd.vdownloaders.com` and stores `docUrl` / `docName`.
2. `pipeline.js` injects a fully automated overlay; the original pages are never shown.
3. Filename dialog (editable), then the download starts; the tab closes automatically when finished.

### Updates
- 12 h alarm (or popup "Check now") → GitHub Releases API → native host silent install + reload (no badge, no notification).

## Verification (v3.1.3)
- `node tests/self-check.mjs` — 8-language overlay/popup keys, no missing-key fallback, manifest version and native-host origin, PNG icons, JS syntax, content-button restore logic.

## Design decisions (ponytail)

- Both engines ask for the filename before saving — one consistent UX across engines.
- No html2canvas / jsPDF injected into the Scribd page; the Script PDF engine builds the PDF in an offscreen document from page data.
- Observer is throttled and short-circuits once our button exists.
- Progress polling is capped (240 ticks ≈ 2 min) so a stuck worker never leaks an interval.
- Shadow DOM isolates our button from Scribd's CSS.
- No `location.reload()` anywhere in the pipeline (hard rule since 2.1.6).

## Repo structure

```
.github/workflows/release.yml   # tag v* → Chrome + Firefox ZIPs
icons/                          # 16/28/32/48/128
libs/i18n.js                    # localization
engines/backup/                 # Script PDF engine
*.js / *.html / *.css           # runtime
README.md / README.tr.md / README.de.md
ARCHITECTURE.md CHANGELOG.md CONTRIBUTING.md FAQ.md SECURITY.md SUPPORT.md TESTING.md CODE_OF_CONDUCT.md
```

Maintained by Tarık Eler — https://github.com/tarikelertarnak