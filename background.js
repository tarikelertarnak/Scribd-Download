/**
 * Scribd Download
 * Background Service Worker
 * Developed by Tarık Eler (https://github.com/TARIKTR1099)
 */

importScripts('libs/i18n.js');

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

// ponytail: sadece ilgili sekme tamamlandığında storage/scripting çağrısı yapılır.
// Diğer sekmelerde hiç çalışmaz ( MV3 "yavaşlatıyor" uyarısını önler ).
let activeTabId = null;

const REPO = 'tarikelertarnak/Scribd-Download';
const RELEASES_API = `https://api.github.com/repos/${REPO}/releases/latest`;
const ALARM = 'scribd-update-check';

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
        const state = { checking: true, error: null };
        try {
            const res = await fetch(RELEASES_API, { headers: { 'Accept': 'application/vnd.github+json' } });
            if (!res.ok) throw new Error('HTTP ' + res.status);
            const rel = await res.json();
            const latest = String(rel.tag_name || '').replace(/^v/, '');
            const cur = UpdateManager.currentVersion();
            const hasUpdate = UpdateManager.compare(latest, cur) > 0;
            const isFF = await UpdateManager.isFirefox();
            const suffix = isFF ? 'firefox' : 'chrome';
            const asset = (rel.assets || []).find(a => a.name && a.name.includes('-' + suffix + '.zip')) || (rel.assets || [])[0];
            const out = {
                checking: false, error: null, hasUpdate, latest, current: cur,
                version: latest, tag: rel.tag_name,
                releaseUrl: rel.html_url || `https://github.com/${REPO}/releases/latest`,
                assetName: asset ? asset.name : null,
                assetUrl: asset ? asset.browser_download_url : null,
                checkedAt: Date.now()
            };
            await chrome.storage.local.set({ updateState: out });
            await UpdateManager.applyBadge(out);
            if (hasUpdate) UpdateManager.notify(out);
            return out;
        } catch (e) {
            const out = { checking: false, error: e.message, hasUpdate: false, checkedAt: Date.now() };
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
    download: async () => {
        const s = await chrome.storage.local.get(['updateState']);
        const st = s.updateState || {};
        if (!st.assetUrl) return { success: false, error: 'no asset' };
        try {
            const id = await chrome.downloads.download({ url: st.assetUrl, filename: st.assetName || 'scribd-update.zip', saveAs: false, conflictAction: 'overwrite' });
            return { success: true, id };
        } catch (e) { return { success: false, error: e.message }; }
    },
    schedule: async () => {
        try {
            await chrome.alarms.create(ALARM, { periodInMinutes: 720 }); // 12h
        } catch (_) {}
    }
};

// ponytail: startup'ta API çağrısı YOK — ilk kontrolü alarma bırak (tarayıcı yavaşlatma uyarısını önler).
// Kullanıcı popup'tan "Şimdi kontrol et" derse check() doğrudan çalışır.
UpdateManager.schedule();

chrome.alarms.onAlarm.addListener((a) => {
    if (a.name === ALARM) UpdateManager.enabled().then(on => { if (on) UpdateManager.check(); });
});

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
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
            let safeFilename = request.filename.replace(/[^a-z0-9\s\-_\u00C0-\u00FF\.]/gi, '').trim().replace(/\s+/g, '_');
            if (!safeFilename.includes('.')) safeFilename += ".pdf";
            chrome.downloads.download({
                url: request.url,
                filename: safeFilename,
                saveAs: false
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
            activeTabId = newTab.id; // KRİTİK: onUpdated guard'ı bununla eşleşir, yoksa autopilot hiç çalışmaz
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
});

// ponytail: keepalive portu kaldırıldı — service worker'ı 20 sn'de bir uyandırıp
// "tarayıcıyı yavaşlatıyor" uyarısına yol açıyordu. MV3 zaten gerektiğinde uyandırır.

// ponytail: önce hafif bayrak kontrolü; sadece ilgili sekme tamamlandığında storage oku.
// Bir indirme aktif değilse (çoğu zaman) hiç storage/ scripting çağrısı yapılmaz.
chrome.tabs.onUpdated.addListener(async (tabId, changeInfo) => {
    if (changeInfo.status !== 'complete') return;
    if (activeTabId == null || tabId !== activeTabId) return; // kritik: diğer sekmelerde hiç çalışmaz
    activeTabId = null;
    const state = await StateManager.get();
    if (!state.active || tabId !== state.tabId) return;
    chrome.scripting.executeScript({
        target: { tabId },
        func: injectAutopilot,
        args: [state.docUrl, state.language, self.I18n, state.docName || '']
    });
});

function injectAutopilot(urlToPaste, langCode, Translations, docName) {
    const currentUrl = window.location.href;
    const T = Translations[langCode]?.toast || Translations['en'].toast;
    const updateStatusUI = (step, title, status, type = "info", customHelp = null) => {
        let container = document.getElementById('spd-ui-root');
        if (!container) {
            const style = document.createElement('style');
            style.innerHTML = `
                #spd-ui-root { position: fixed; top: 20px; left: 50%; transform: translateX(-50%); z-index: 2147483647; font-family: 'Inter', system-ui, sans-serif; display: flex; flex-direction: column; gap: 8px; width: 380px; pointer-events: none; }
                .spd-toast { pointer-events: auto; background: rgba(20,20,24,0.98); backdrop-filter: blur(12px); border: 1px solid rgba(255,255,255,0.15); padding: 16px; border-radius: 12px; box-shadow: 0 12px 40px rgba(0,0,0,0.6); color: #fff; animation: spd-slide 0.4s cubic-bezier(0.2,0.8,0.2,1); display: flex; align-items: start; gap: 14px; position: relative; }
                .spd-icon { font-size: 22px; line-height: 1; margin-top: 2px; }
                .spd-content { flex: 1; }
                .spd-title { font-weight: 700; font-size: 14px; margin-bottom: 4px; display: block; letter-spacing: -0.01em; }
                .spd-status { font-size: 13px; opacity: 0.85; line-height: 1.4; color: #a1a1aa; font-weight: 500; }
                .spd-progress { height: 4px; background: rgba(255,255,255,0.1); border-radius: 2px; margin-top: 12px; overflow: hidden; }
                .spd-bar { height: 100%; background: #00e676; transition: width 0.5s ease; box-shadow: 0 0 10px rgba(0,230,118,0.5); }
                .spd-help { margin-top: 12px; font-size: 12px; background: rgba(255,82,82,0.1); border: 1px solid rgba(255,82,82,0.3); padding: 10px; border-radius: 6px; color: #ff8a80; line-height: 1.4; display: block; }
                .spd-help-warn { margin-top: 12px; font-size: 12px; background: rgba(245,158,11,0.1); border: 1px solid rgba(245,158,11,0.3); padding: 10px; border-radius: 6px; color: #fcd34d; line-height: 1.4; display: block; }
                .spd-close { position: absolute; top: 8px; right: 8px; background: transparent; border: none; color: rgba(255,255,255,0.3); cursor: pointer; font-size: 16px; line-height: 1; padding: 4px; }
                @keyframes spd-slide { from { transform: translateY(-20px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
            `;
            document.head.appendChild(style);
            container = document.createElement('div');
            container.id = 'spd-ui-root';
            document.body.appendChild(container);
        }
        const config = { info: { color: "#3b82f6", icon: "💎" }, wait: { color: "#f59e0b", icon: "⏳" }, manual: { color: "#f59e0b", icon: "👆" }, success: { color: "#10b981", icon: "✨" }, error: { color: "#ef4444", icon: "⚠️" } };
        const c = config[type] || config.info;
        const pct = Math.min(100, (step / 4) * 100);
        const helpClass = (type === 'manual' || type === 'wait') ? 'spd-help-warn' : 'spd-help';
        container.innerHTML = `<div class="spd-toast"><button class="spd-close">×</button><div class="spd-icon">${c.icon}</div><div class="spd-content"><span class="spd-title" style="color:${c.color}">${title}</span><div class="spd-status">${status}</div>${type !== 'error' && type !== 'manual' ? `<div class="spd-progress"><div class="spd-bar" style="width:${pct}%"></div></div>` : ''}${customHelp ? `<div class="${helpClass}">${customHelp}</div>` : ''}</div></div>`;
        container.querySelector('.spd-close').onclick = () => container.remove();
    };

    if (currentUrl.includes('ilide.info')) {
        updateStatusUI(3, T.analyzing.title, T.analyzing.desc, "wait");
        let attempts = 0;
        const checkIframe = setInterval(() => {
            attempts++;
            const errorWrapper = document.querySelector('#errorContainer, .error-container');
            if (errorWrapper && errorWrapper.offsetParent !== null) { clearInterval(checkIframe); updateStatusUI(4, T.error_detected.title, T.error_detected.desc, "error", T.error_detected.help); return; }
            const viewerFrame = document.querySelector('iframe[src*="viewer.html"]');
            if (viewerFrame) {
                const urlParam = new URL(viewerFrame.src).searchParams.get('file');
                if (urlParam) {
                    clearInterval(checkIframe);
                    updateStatusUI(3, T.validating.title, T.validating.desc, "wait");
                    chrome.runtime.sendMessage({ action: "validate_download", url: decodeURIComponent(urlParam), docName }, (r) => {
                        if (r?.valid) updateStatusUI(4, T.success.title, T.success.desc, "success");
                        else updateStatusUI(4, T.error_damaged.title, T.error_damaged.desc, "error", T.error_damaged.help);
                    });
                }
            }
            if (attempts >= 45) { clearInterval(checkIframe); updateStatusUI(4, T.error_timeout.title, T.error_timeout.desc, "error", T.error_timeout.help); }
        }, 1000);
        return;
    }

    const bodyText = document.body.innerText || "";
    const isWaitPage = bodyText.includes('Please wait a moment') || bodyText.includes('ready in');
    const finalLink = document.getElementById('btn-download');
    if (isWaitPage || finalLink?.href?.includes('ilide')) {
        updateStatusUI(3, T.wait.title, T.wait.desc, "wait");
        const checkTimer = setInterval(() => {
            const link = document.getElementById('btn-download');
            if (link?.href?.includes('ilide')) {
                clearInterval(checkTimer);
                updateStatusUI(3, T.redirect.title, T.redirect.desc, "success");
                window.location.href = link.href;
            }
        }, 500);
        return;
    }

    const input = document.getElementById('url') || document.querySelector('input[name="url"]');
    const stage1Btn = document.querySelector('button[type="submit"].btn-primary');
    if (input && stage1Btn && !document.querySelector('.cf-turnstile')) {
        updateStatusUI(1, T.init.title, T.init.desc, "info");
        setTimeout(() => {
            input.value = urlToPaste;
            input.dispatchEvent(new Event('input', { bubbles: true }));
            stage1Btn.click();
        }, 800);
        return;
    }

    const downloadBtn = document.querySelector('button.btn-primary');
    const cloudflareBox = document.querySelector('.cf-turnstile');
    if (downloadBtn && !input) {
        if (cloudflareBox && cloudflareBox.offsetParent !== null) {
            updateStatusUI(2, T.verify.title, T.verify.desc, "wait");
            const checkLoop = setInterval(() => {
                const responseInput = document.querySelector('[name="cf-turnstile-response"]');
                if (responseInput?.value) {
                    clearInterval(checkLoop);
                    updateStatusUI(2, T.verify_done.title, T.verify_done.desc, "success");
                    downloadBtn.click();
                }
            }, 800);
        } else {
            updateStatusUI(2, T.verify_done.title, T.verify_done.desc, "success");
            downloadBtn.click();
        }
    }
}

// pair-extraordinaire collaboration marker
