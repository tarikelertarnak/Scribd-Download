# Architecture — Scribd-Download

## Overview

MV3 browser extension for Chrome and Firefox. Kept intentionally small and boring: three runtime files plus one localization library.

## Runtime layers

| File | Role |
|---|---|
| `manifest.json` | MV3 manifest, host permissions, Chrome + Firefox background, content script on `*.scribd.com` |
| `content.js` | Replaces every download surface on the Scribd page with our green button; single `querySelector`, throttled observer, no heavy libraries |
| `background.js` | Update manager (12 h alarm), external downloader, autopilot injection gated by `activeTabId` |
| `libs/i18n.js` | 8-language dictionary, `I18n.resolve()` device-language detection, `I18n.t()` safe getter |
| `popup.html` | Popup UI, language selector (EN/TR/DE first), link download, update controls, settings |

## Data flow

1. User clicks our green button on a Scribd document → `content.js` sends `open_external_downloader`.
2. `background.js` opens `scribd.vdownloaders.com`, stores state and sets `activeTabId`.
3. `tabs.onUpdated(status=complete)` fires for that tab only → `injectAutopilot()` pastes the URL and follows the download flow.
4. Update check runs on a 12 h alarm (or popup "Check now") → GitHub Releases API → badge + notification + browser-matched ZIP.

## Design decisions (ponytail)

- No html2canvas / jsPDF: the external downloader already produces the PDF; injecting PDF libraries added 563 KB per page and triggered the "slowing your browser" warning.
- Observer is throttled to 1 s and short-circuits once our button exists.
- `activeTabId` is a lightweight guard so other tabs never trigger autopilot/storage work.
- Shadow DOM isolates our button from Scribd's CSS.

## Repo structure

```
.github/workflows/release.yml   # tag v* → Chrome + Firefox ZIPs
icons/                          # 16/32/48/128
libs/i18n.js                    # localization
*.js / *.html / *.css           # runtime
README.md / README.tr.md / README.de.md
ARCHITECTURE.md CHANGELOG.md CONTRIBUTING.md FAQ.md SECURITY.md SUPPORT.md TESTING.md CODE_OF_CONDUCT.md
```

Maintained by Tarık Eler — https://github.com/tarikelertarnak
