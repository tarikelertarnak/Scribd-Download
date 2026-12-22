/**
 * Scribd Download
 * Background Service Worker
 * Developed by Tarık Eler (https://github.com/tarikelertarnak)
 */

// ponytail v2.5: Chrome service worker importScripts kullanır; Firefox event page
// aynı dosyaları background.scripts ile yükler. İki ortamda da güvenli olmak için koruma.
if (typeof importScripts === 'function') importScripts('libs/i18n.js', 'engines/backup/background.js');
// ponytail v2.5: Studocu/Scribd debugger motoru ESM — sadece istenince yüklenir.
// Firefox event page'de dynamic import yok; orada Studocu motoru doğrudan mesajlaşır.

const StateManager = {
    get: async () => {
        // ponytail: stored preference wins, then browser UI language, then English (I18n.resolve).
        const uiLang = (chrome.i18n && chrome.i18n.getUILanguage) ? chrome.i18n.getUILanguage() : 'en';
        const resolve = (stored) => (self.I18n && self.I18n.resolve)
            ? self.I18n.resolve([uiLang], stored)
            : (stored || 'en');
        try {
            const result = await chrome.storage.local.get(['automationState', 'language']);
            const state = result.automationState || { tabId: null, docUrl: null, docName: '', active: false };
            return { ...state, language: resolve(result.language) };
        } catch (e) {
            return { tabId: null, docUrl: null, docName: '', active: false, language: resolve() };
        }
    },
    set: async (state) => {
        await chrome.storage.local.set({ automationState: state });
    }
};

const REPO = 'tarikelertarnak/Scribd-Download';
const RELEASES_API = `https://api.github.com/repos/${REPO}/releases/latest`;
const ALARM = 'scribd-update-check';
const NATIVE_HOST = 'com.tarikelertarnak.scribdupdate';

const UpdateManager = {
    // ponytail: default ON; user can disable from popup. Stored as {autoUpdate:boolean}.
    enabled: async () => {
        const r = await chrome.storage.local.get(['autoUpdate']);
        return r.autoUpdate !== false;
    },
    setEnabled: async (v) => { await chrome.storage.local.set({ autoUpdate: !!v }); },
    currentVersion: () => chrome.runtime.getManifest().version,
    isFirefox: async () => {
        try {
            if (chrome.runtime.getBrowserInfo) {
                const info = await chrome.runtime.getBrowserInfo();
                return /firefox/i.test(info.name || '');
            }
        } catch (_) {}
        return false;
    },
    compare: (a, b) => {
        const pa = String(a).replace(/^v/, '').split(/[.\-]/).map(Number);
        const pb = String(b).replace(/^v/, '').split(/[.\-]/).map(Number);
        for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
            const d = (pa[i] || 0) - (pb[i] || 0);
            if (d) return d > 0 ? 1 : -1;
        }
        return 0;
    },
    check: async () => {
        // ponytail: hata durumunda önceki geçerli state'i KORU — rate-limit/anlık kopma
        // "güncelleme yok" diye yanıltmasın. only-check yeniden denenebilir.
        const prev = await chrome.storage.local.get(['updateState']);
        const previous = prev.updateState && !prev.updateState.error ? prev.updateState : null;
        try {
            const res = await fetch(RELEASES_API, { headers: { 'Accept': 'application/vnd.github+json', 'Cache-Control': 'no-cache' } });
            if (!res.ok) throw new Error('HTTP ' + res.status);
            const rel = await res.json();
            const latest = String(rel.tag_name || '').replace(/^v/, '');
            const cur = UpdateManager.currentVersion();
            const hasUpdate = UpdateManager.compare(latest, cur) > 0;
            const isFF = await UpdateManager.isFirefox();
            const suffix = isFF ? 'firefox' : 'chrome';
            const assets = {};
            for (const kind of ['chrome', 'firefox']) {
                const a = (rel.assets || []).find(x => x.name && x.name.includes('-' + kind + '.zip'));
                if (a) assets[kind] = a.browser_download_url;
            }
            const asset = (rel.assets || []).find(a => a.name && a.name.includes('-' + suffix + '.zip')) || (rel.assets || [])[0];
            const out = {
                checking: false, error: null, hasUpdate, latest, current: cur,
                version: latest, tag: rel.tag_name,
                releaseUrl: rel.html_url || `https://github.com/${REPO}/releases/latest`,
                assetName: asset ? asset.name : null,
                assetUrl: asset ? asset.browser_download_url : null,
                assets,
                checkedAt: Date.now(),
                autoDownloaded: previous && previous.version === latest && previous.autoDownloaded ? true : false
            };
            await chrome.storage.local.set({ updateState: out });
            await UpdateManager.applyBadge(out);
            if (hasUpdate) UpdateManager.notify(out);
            return out;
        } catch (e) {
            const out = previous
                ? { ...previous, checking: false, lastError: e.message }
                : { checking: false, error: e.message, hasUpdate: false, checkedAt: Date.now() };
            await chrome.storage.local.set({ updateState: out });
            return out;
        }
    },
    applyBadge: async (s) => {
        try {
            if (s.error) await chrome.action.setBadgeText({ text: '!' });
            else if (s.hasUpdate) await chrome.action.setBadgeText({ text: '↑' });
            else await chrome.action.setBadgeText({ text: '' });
            if (s.hasUpdate || s.error) await chrome.action.setBadgeBackgroundColor({ color: s.error ? '#ef4444' : '#3b82f6' });
        } catch (_) {}
    },
    notify: (s) => {
        try {
            chrome.notifications.create('scribd-update-' + s.version, {
                type: 'basic', iconUrl: chrome.runtime.getURL('icons/icon48.png'),
                title: 'Scribd Download', message: s.version + ' — ' + (typeof self !== 'undefined' && self.I18n ? self.I18n.t('en','update','available') : 'Update available')
            });
        } catch (_) {}
    },
    native: (msg) => new Promise((resolve) => {
        // ponytail: yerel host yoksa/yanıt vermezse 3 sn içinde çöz, asılı kalma.
        let done = false;
        const timer = setTimeout(() => { if (!done) { done = true; resolve({ ok: false, error: 'native host timeout' }); } }, 3000);
        try {
            chrome.runtime.sendNativeMessage(NATIVE_HOST, msg, (res) => {
                if (done) return;
                done = true; clearTimeout(timer);
                resolve(res || { ok: false, error: 'no native response' });
            });
        } catch (e) {
            if (!done) { done = true; clearTimeout(timer); resolve({ ok: false, error: e.message }); }
        }
    }),
    download: async () => {
        const s = await chrome.storage.local.get(['updateState']);
        const st = s.updateState || {};
        if (!st.assetUrl) return { success: false, error: 'no asset' };
        const suffix = (await UpdateManager.isFirefox()) ? 'firefox' : 'chrome';
        const asset = (st.assets && st.assets[suffix]) || st.assetUrl;
        const res = await UpdateManager.native({ type: 'update', zipUrl: asset, version: st.version || st.latest });
        if (res && res.ok) {
            const cur = await chrome.storage.local.get(['updateState']);
            await chrome.storage.local.set({ updateState: { ...(cur.updateState || {}), installed: true, autoDownloaded: true } });
            // ponytail: diskteki dosyalar değişti; tarayıcı yeni manifest'i görmek için
            // eklentiyi yeniden yükler (kullanıcı dokunmaz).
            setTimeout(() => { try { chrome.runtime.reload(); } catch (e) {} }, 400);
            return { success: true, installed: res.installed || [] };
        }
        return { success: false, error: (res && res.error) || 'native host unavailable' };
    },
    schedule: async () => {
        try {
            await chrome.alarms.create(ALARM, { periodInMinutes: 720 }); // 12h
        } catch (_) {}
    }
};

// ponytail v2.5: açılışta + periyodik kontrol; yeni sürüm varsa native host
// ZIP'i %TEMP%'e indirir, kurulu eklenti dizinini değiştirir ve runtime.reload()
// ile kullanıcı hiçbir şey yapmadan günceller.
const autoRun = async () => {
    if (!(await UpdateManager.enabled())) return;
    const s = await UpdateManager.check();
    if (s && s.hasUpdate && s.assetUrl) {
        const d = await UpdateManager.download();
        const cur = await chrome.storage.local.get(['updateState']);
        if (cur.updateState) {
            await chrome.storage.local.set({ updateState: { ...cur.updateState, autoDownloaded: !!(d && d.success), installError: d && d.error ? d.error : null } });
            await UpdateManager.applyBadge({ ...cur.updateState, hasUpdate: true, error: null });
        }
    }
};
UpdateManager.schedule();
autoRun();
chrome.runtime.onInstalled.addListener(autoRun);
chrome.runtime.onStartup && chrome.runtime.onStartup.addListener(autoRun);

chrome.alarms.onAlarm.addListener((a) => {
    if (a.name === ALARM) autoRun();
});

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === 'close_tab') {
        const id = sender.tab && sender.tab.id;
        if (id != null) {
            try { const p = chrome.tabs.remove(id); if (p && p.catch) p.catch(() => {}); } catch (e) {}
        }
        sendResponse({ success: true });
        return true;
    }
    if (request.action === 'update_check') { UpdateManager.check().then(sendResponse); return true; }
    if (request.action === 'update_status') {
        chrome.storage.local.get(['updateState'], (r) => sendResponse(r.updateState || null));
        return true;
    }
    if (request.action === 'update_toggle') { UpdateManager.setEnabled(request.value).then(() => sendResponse({ success: true })); return true; }
    if (request.action === 'update_download') { UpdateManager.download().then(sendResponse); return true; }
    if (request.action === 'capture_tab') {
        chrome.tabs.captureVisibleTab(null, { format: "png" }, (dataUrl) => {
            if (chrome.runtime.lastError) {
                sendResponse({ success: false, error: chrome.runtime.lastError.message });
            } else {
                sendResponse({ success: true, image: dataUrl });
            }
        });
        return true;
    }

    if (request.action === "fetch_image") {
        fetch(request.url)
            .then(r => r.blob())
            .then(blob => {
                const reader = new FileReader();
                reader.onloadend = () => sendResponse({ success: true, data: reader.result });
                reader.readAsDataURL(blob);
            })
            .catch(e => sendResponse({ success: false, error: e.message }));
        return true;
    }

    if (request.action === "validate_download") {
        fetch(request.url, { method: 'HEAD' })
            .then(response => {
                const type = response.headers.get('content-type');
                const length = response.headers.get('content-length');
                const size = length ? parseInt(length) : null;
                const isValidType = type && (type.includes('pdf') || type.includes('octet') || type.includes('force-download'));
                const isValid = response.ok && (size === null ? isValidType : size > 2048);
                if (isValid) {
                    const rawName = request.docName || 'Scribd_Document';
                    let safeFilename = rawName.replace(/[^a-z0-9\s\-_\u00C0-\u00FF\.]/gi, '').trim().replace(/\s+/g, '_') || 'Scribd_Document';
                    if (!safeFilename.includes('.')) safeFilename += ".pdf";
                    chrome.downloads.download({ url: request.url, filename: safeFilename, saveAs: true });
                    sendResponse({ valid: true });
                } else {
                    sendResponse({ valid: false, reason: `type=${type}, size=${size}` });
                }
            })
            .catch(err => sendResponse({ valid: false, reason: `Network Error: ${err.message}` }));
        return true;
    }

    if (request.action === "download_pdf") {
        try {
            // ponytail: sadece gerçek PDF/doc URL'si indir — .htm/.html sayfa URL'si
            // gelirse reddet (yanlış format indirmesinin kök nedeni buydu).
            const url = String(request.url || '');
            if (!/^https?:\/\//i.test(url) || /\.html?(\?|#|$)/i.test(url)) {
                sendResponse({ success: false, error: 'invalid file URL' });
                return true;
            }
            // ponytail v2.1.7: HER ZAMAN PDF — kaynak PDF, dönüşüm yok.
            const fmt = 'pdf';
            let safeFilename = String(request.filename || 'Scribd_Document')
                .replace(/[^a-z0-9\s\-_\u00C0-\u00FF\.]/gi, '').trim().replace(/\s+/g, '_');
            safeFilename = safeFilename.replace(/\.(pdf|docx|txt|htm|html)$/i, '') + '.pdf';
            chrome.downloads.download({
                url: url,
                filename: safeFilename,
                saveAs: false,
                conflictAction: 'uniquify'
            }, (downloadId) => {
                if (chrome.runtime.lastError) sendResponse({ success: false, error: chrome.runtime.lastError.message });
                else sendResponse({ success: true, id: downloadId });
            });
        } catch (e) {
            sendResponse({ success: false, error: e.message });
        }
        return true;
    }

    if (request.action === "open_external_downloader") {
        const targetUrl = "https://scribd.vdownloaders.com/";
        chrome.tabs.create({ url: targetUrl }, async (newTab) => {
            // ponytail v2.1.0: otomasyon artık pipeline.js content script'inde (document_start).
            await StateManager.set({
                docUrl: request.docUrl,
                docName: request.docName || '',
                active: true,
                tabId: newTab.id
            });
            sendResponse({ success: true });
        });
        return true;
    }

    // ponytail v2.5: motor seçimi — varsayılan ergs0204/scribd-pdf-downloader
    // offscreen PDF builder; 'legacy' = 2.1.6 güncellenmiş vdownloaders pipeline;
    // 'studocu' = Studocu/Scribd ESM debugger motoru.
    if (request.action === "download_engine") {
        if (chrome.storage && chrome.storage.local) {
            chrome.storage.local.set({ engine: request.engine || 'default' });
        }
        const engine = request.engine || 'default';
        const url = request.docUrl || '';
        if (engine === 'studocu') {
            // ponytail v2.5: ESM Studocu motoru sadece bu seçenek seçildiğinde yüklenir.
            // Firefox event page'de ESM classic script'te import edilemez.
            if (typeof importScripts === 'function') {
                try {
                    importScripts('engines/studocu/bridge.js');
                    // bridge.js yüklenince kendi onMessage dinleyicisi 'enqueue' işler.
                    chrome.runtime.sendMessage({ type: 'enqueue', target: 'studocu', urls: [url], formats: ['pdf'] }, (r) => {
                        sendResponse({ success: !!(r && !r.error), engine: 'studocu', result: r });
                    });
                } catch (e) { sendResponse({ success: false, engine: 'studocu', error: e.message }); }
            } else {
                sendResponse({ success: false, engine: 'studocu', error: 'Studocu ESM engine requires a service worker' });
            }
            return true;
        }
        if (engine === 'default' || engine === 'backup') {
            (async () => {
                try {
                    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
                    if (!tab || !tab.id) throw new Error('no active tab');
                    let frames = [];
                    if (chrome.webNavigation && chrome.webNavigation.getAllFrames) {
                        frames = await chrome.webNavigation.getAllFrames({ tabId: tab.id }) || [];
                    }
                    const frame = frames.find(f => f.url && /scribd\.com/i.test(f.url)) || { frameId: 0 };
                    let prepared;
                    try {
                        prepared = await chrome.tabs.sendMessage(tab.id, { type: 'prepare-job' }, { frameId: frame.frameId });
                    } catch (_) {
                        await chrome.scripting.executeScript({ target: { tabId: tab.id, frameIds: [frame.frameId] }, files: ['engines/backup/content.js'] });
                        prepared = await chrome.tabs.sendMessage(tab.id, { type: 'prepare-job' }, { frameId: frame.frameId });
                    }
                    if (!prepared || !prepared.ok) throw new Error((prepared && prepared.error) || 'page not ready');
                    const started = await startJob(prepared.job);
                    sendResponse({ success: !!(started && started.ok), engine: 'default', result: started });
                } catch (e) { sendResponse({ success: false, engine: 'default', error: e.message }); }
            })();
            return true;
        }
        // legacy: 2.1.6 güncellenmiş vdownloaders/ilide pipeline
        chrome.tabs.create({ url: "https://scribd.vdownloaders.com/" }, async (newTab) => {
            await StateManager.set({ docUrl: url, docName: request.docName || '', active: true, tabId: newTab.id });
            sendResponse({ success: true, engine: 'legacy' });
        });
        return true;
    }

    if (request.action === "engine_status") {
        getBackupStatus().then(sendResponse);
        return true;
    }
});

// ponytail: v2.1.0 — eski scripting tabanlı otomasyon akışı kaldırıldı.
// Artık pipeline.js content script'i vdownloaders + ilide host'larında document_start'ta
// kendi kendine çalışıyor; background yalnızca indirme/update mesajlarını işler.

// pair-extraordinaire collaboration marker
