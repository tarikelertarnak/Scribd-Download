/**
 * Scribd Download - popup logic (external file: MV3 CSP safe).
 * Developed by Tarık Eler (https://github.com/tarikelertarnak)
 */
(function () {
    'use strict';
    var $ = function (id) { return document.getElementById(id); };
    var L = (typeof I18n !== 'undefined') ? I18n : null;
    var t = function (code, sec, key) { return L ? L.t(code, sec, key) : key; };
    var sel = $('lang-select'), urlInput = $('url-input'), dlBtn = $('download-btn'), msg = $('msg');
    var prog = $('dl-progress'), progBar = $('dl-progress-bar');
    var enableToggle = $('enable-plugin');
    var autoToggle = $('auto-update'), checkBtn = $('check-btn'), dlUpdateBtn = $('dl-btn'), updStatus = $('update-status');
    var autoCloseToggle = $('auto-close');
    var engineSel = $('engine-select');
    var code = 'en', lastUpdateState = null, engine = 'default', busy = false, progressTimer = null;

    var map = {
        title: ['popup','title'], subtitle: ['popup','subtitle'],
        'link-title': ['popup','link_download'],
        'enable-label': ['popup','enable'], 'enable-desc': ['popup','enable_desc'],
        'autoclose-label': ['popup','auto_close'], 'autoclose-desc': ['popup','auto_close_desc'],
        'auto-label': ['update','auto_update'], 'auto-desc': ['update','auto_desc'],
        'lang-label': ['popup','language'], 'settings-title': ['popup','settings'],
        'engine-label': ['popup','engine_label'], 'engine-desc': ['popup','engine_desc'],
        'footer-text': ['popup','footer'], 'download-btn-text': ['popup','download_action'],
        'check-btn-text': ['update','check'], 'dl-btn': ['update','download'],
        'status-text': ['popup','status']
    };
    var engineIcons = {
        'default': '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M15.914 4a1.5 1.5 0 0 0-2.474-1.561l-9 9A1.5 1.5 0 0 0 5.5 14h4.002a.5.5 0 0 1 .471.666L8.086 20a1.5 1.5 0 0 0 2.475 1.56l9-9A1.5 1.5 0 0 0 18.5 10h-3.997a.5.5 0 0 1-.472-.667z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
        'legacy': '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M18 6L7 17l-5-5m20-2l-7.5 7.5L13 16" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>'
    };

    function render(c) {
        code = c;
        document.documentElement.lang = c;
        document.title = t(c, 'popup', 'title');
        Object.keys(map).forEach(function (id) {
            var el = $(id), pair = map[id];
            if (el) el.textContent = t(c, pair[0], pair[1]);
        });
        if (enableToggle && $('status-chip')) $('status-chip').classList.toggle('off', !enableToggle.checked);
        urlInput.placeholder = t(c, 'popup', 'url_placeholder');
        if (engineSel) {
            Array.prototype.forEach.call(engineSel.options, function (o) {
                var lbl = (L && L.engineLabel && L.engineLabel[c] && L.engineLabel[c][o.value]) || null;
                if (lbl) {
                    o.textContent = '';
                    o.appendChild(document.createTextNode(lbl));
                    o.dataset.label = lbl;
                }
            });
            engineSel.value = engine;
            engineSel.disabled = busy;
            var eIcon = $('engine-icon');
            if (eIcon) eIcon.innerHTML = engineIcons[engine] || engineIcons['default'];
        }
        if (sel.value !== c && sel.value !== 'auto') sel.value = c;
        renderUpdateState(lastUpdateState);
    }

    // ponytail: ilk seçenek HER ZAMAN "cihaz dili" (auto) — navigator dilini izler, varsayılan bu.
    var device = L ? L.resolve(navigator.languages || [navigator.language]) : 'en';
    var flags = { en: '🇬🇧', tr: '🇹🇷', de: '🇩🇪', es: '🇪🇸', fr: '🇫🇷', it: '🇮🇹', pt: '🇵🇹', ru: '🇷🇺' };
    var autoOpt = document.createElement('option');
    autoOpt.value = 'auto';
    autoOpt.textContent = '🖥️ ' + t(device, 'popup', 'device_lang') + ' (' + ((L && L.langName && L.langName[device]) ? L.langName[device] : device) + ')';
    autoOpt.selected = true;
    sel.appendChild(autoOpt);
    (L ? L.supported : ['en']).forEach(function (c) {
        var o = document.createElement('option');
        o.value = c;
        o.textContent = (flags[c] ? flags[c] + ' ' : '') + ((L && L.langName && L.langName[c]) ? L.langName[c] : c);
        sel.appendChild(o);
    });

    try {
        var m = chrome.runtime.getManifest();
        if (m.version) $('ver').textContent = 'v' + m.version;
    } catch (e) {}

    // ponytail v3.1.1: hata kodları İngilizce gelir; arayüz kendi dilinde kalır.
    function localizeUpdateError(err) {
        var e = String(err || '');
        if (/timeout/i.test(e)) return t(code, 'update', 'err_timeout');
        if (/native host unavailable|no native response|failed to connect/i.test(e)) return t(code, 'update', 'err_host');
        if (/http 4|rate limit|403|429/i.test(e)) return t(code, 'update', 'err_network');
        if (/no asset/i.test(e)) return t(code, 'update', 'err_asset');
        return t(code, 'update', 'err_generic');
    }
    // ponytail v3.1.2: otomatik güncelleme açıkken manuel "Güncelle" butonu gösterilmez;
    // kapalıyken kullanıcı isterse tek tıkla güncelleyebilir.
    function showManualUpdate() {
        return !!(lastUpdateState && lastUpdateState.hasUpdate && autoToggle && !autoToggle.checked);
    }
    function renderUpdateState(s) {
        lastUpdateState = s;
        updStatus.classList.remove('err', 'busy', 'ok');
        dlUpdateBtn.style.display = showManualUpdate() ? '' : 'none';
        if (!s) { updStatus.textContent = t(code,'update','last') + ': —'; return; }
        if (s.checking) { updStatus.classList.add('busy'); updStatus.textContent = '…'; return; }
        if (s.error) { updStatus.classList.add('err'); updStatus.textContent = t(code,'update','failed') + ': ' + localizeUpdateError(s.error); return; }
        if (s.hasUpdate) {
            if (s.installError) {
                updStatus.classList.add('err');
                updStatus.innerHTML = '<span class="pill new">' + t(code,'update','available') + '</span> · <b>' + (s.version || s.latest) + '</b> · ' + t(code,'update','install_failed') + ': ' + localizeUpdateError(s.installError);
            } else if (s.autoDownloaded) {
                updStatus.classList.add('busy');
                updStatus.innerHTML = '<span class="pill new">' + t(code,'update','available') + '</span> · <b>' + (s.version || s.latest) + '</b> · ' + t(code,'update','installing');
            } else {
                updStatus.innerHTML = '<span class="pill new">' + t(code,'update','available') + '</span> · ' + t(code,'update','newver') + ' <b>' + (s.version || s.latest) + '</b>';
            }
        } else {
            updStatus.classList.add('ok');
            updStatus.innerHTML = '<span class="pill">' + t(code,'update','uptodate') + '</span> · ' + t(code,'update','current') + ' <b>' + (s.current || '') + '</b>';
        }
    }

    chrome.storage.local.get(['language', 'pipelineEnabled', 'autoUpdate', 'autoClose', 'updateState', 'engine'], function (r) {
        enableToggle.checked = r.pipelineEnabled !== false;
        autoToggle.checked = r.autoUpdate !== false;
        if (autoCloseToggle) autoCloseToggle.checked = r.autoClose !== false;
        engine = (r.engine === 'legacy') ? 'legacy' : 'default';
        lastUpdateState = r.updateState || null;
        var saved = r.language;
        var effective = (saved && saved !== 'auto' && L && L.supported.indexOf(saved) > -1) ? saved : device;
        sel.value = (!saved || saved === 'auto') ? 'auto' : effective;
        render(effective);
        if (chrome.runtime && chrome.runtime.sendMessage) {
            chrome.runtime.sendMessage({ action: 'update_check' }, function (s) {
                if (s && !s.checking) renderUpdateState(s);
            });
            chrome.runtime.sendMessage({ action: 'engine_status' }, function (s) {
                updateEngineProgress(s && s.state);
            });
        }
    });

    sel.addEventListener('change', function () {
        if (sel.value === 'auto') chrome.storage.local.remove('language');
        else chrome.storage.local.set({ language: sel.value });
        render(sel.value === 'auto' ? device : sel.value);
    });
    enableToggle.addEventListener('change', function () {
        chrome.storage.local.set({ pipelineEnabled: enableToggle.checked });
        if ($('status-chip')) $('status-chip').classList.toggle('off', !enableToggle.checked);
    });
    autoToggle.addEventListener('change', function () {
        chrome.storage.local.set({ autoUpdate: autoToggle.checked });
        renderUpdateState(lastUpdateState);
    });
    if (autoCloseToggle) autoCloseToggle.addEventListener('change', function () { chrome.storage.local.set({ autoClose: autoCloseToggle.checked }); });
    if (engineSel) engineSel.addEventListener('change', function () {
        engine = engineSel.value || 'default';
        chrome.storage.local.set({ engine: engine });
        var eIcon = $('engine-icon');
        if (eIcon) eIcon.innerHTML = engineIcons[engine] || engineIcons['default'];
    });

    function send(action, cb) {
        if (chrome.runtime && chrome.runtime.sendMessage) chrome.runtime.sendMessage({ action: action }, cb || function () {});
    }
    checkBtn.addEventListener('click', function () {
        checkBtn.disabled = true;
        renderUpdateState({ checking: true });
        send('update_check', function (s) {
            checkBtn.disabled = false;
            if (s) renderUpdateState(s);
        });
    });
    dlUpdateBtn.addEventListener('click', function () {
        dlUpdateBtn.disabled = true;
        renderUpdateState({ checking: true });
        send('update_download', function (r) {
            dlUpdateBtn.disabled = false;
            if (r && r.success) updStatus.textContent = t(code,'update','downloaded');
            else renderUpdateState({ error: (r && r.error) || 'generic' });
        });
    });

    // Script PDF (default) canvases progress via engine_status; legacy shows indeterminate bar.
    function setProgress(percent, indeterminate) {
        if (!prog || !progBar) return;
        prog.classList.add('on');
        prog.setAttribute('aria-hidden', 'false');
        progBar.classList.toggle('indeterminate', !!indeterminate);
        if (!indeterminate) progBar.style.width = Math.max(4, Math.min(100, percent)) + '%';
    }
    function clearProgress() {
        if (prog) { prog.classList.remove('on'); prog.setAttribute('aria-hidden', 'true'); }
        if (progBar) { progBar.classList.remove('indeterminate'); progBar.style.width = '12%'; }
        if (progressTimer) { clearInterval(progressTimer); progressTimer = null; }
    }
    function updateEngineProgress(st) {
        if (!busy || !st) return;
        if (st.total > 0 && st.phase === 'rendering') {
            setProgress(Math.round(st.completed / st.total * 85), false);
        } else if (st.phase === 'assembling' || st.phase === 'saving') {
            setProgress(92, false);
        }
        // ponytail v3.1.0: motor mesajları İngilizce geliyor; arayüz kendi dilini gösterir.
        if (st.phase === 'rendering') {
            var pct = st.total > 0 ? Math.round(st.completed / st.total * 100) : null;
            msg.textContent = t(code, 'popup', 'engine_rendering') + (pct != null ? ' ' + pct + '%' : '') + '…';
        } else if (st.phase === 'assembling') {
            msg.textContent = t(code, 'popup', 'engine_assembling');
        } else if (st.phase === 'saving' || st.phase === 'preparing') {
            msg.textContent = t(code, 'popup', 'engine_saving');
        }
        if (st.running === false && (st.phase === 'complete' || st.phase === 'failed')) {
            busy = false;
            clearProgress();
            dlBtn.disabled = false;
            engineSel.disabled = false;
            msg.classList.toggle('ok', st.phase === 'complete');
            msg.textContent = st.phase === 'complete'
                ? t(code, 'popup', 'engine_done')
                : t(code, 'popup', 'engine_failed');
        }
    }

    // Periodic status while busy (covers same-worker direct startJob).
    function watchEngine() {
        progressTimer = setInterval(function () {
            if (!busy) { clearProgress(); return; }
            send('engine_status', function (s) { updateEngineProgress(s && s.state); });
        }, 500);
    }

    if (urlInput) urlInput.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') { e.preventDefault(); dlBtn.click(); }
    });

    dlBtn.addEventListener('click', function () {
        var raw = (urlInput.value || '').trim();
        var m = raw.match(/(?:doc|document|embeds|read|book|audiobook)\/(\d+)/);
        if (!m) {
            msg.classList.remove('ok');
            msg.textContent = t(code, 'popup', 'invalid_url');
            return;
        }
        if (enableToggle && !enableToggle.checked) {
            msg.classList.remove('ok');
            msg.textContent = t(code, 'popup', 'disabled');
            return;
        }
        var slug = raw.split('/').filter(Boolean).pop() || ('Scribd_Document_' + m[1]);
        var docName = decodeURIComponent(slug).replace(/[_\-]+/g, ' ').trim() + '.pdf';
        busy = true;
        dlBtn.disabled = true;
        engineSel.disabled = true;
        msg.classList.remove('ok');
        msg.textContent = t(code, 'popup', 'working');
        setProgress(0, true);
        watchEngine();
        if (chrome.runtime && chrome.runtime.sendMessage) {
            chrome.runtime.sendMessage({ action: 'download_engine', engine: engine, docUrl: raw, docName: docName }, function (res) {
                if (res && res.success === false) {
                    busy = false;
                    clearProgress();
                    dlBtn.disabled = false;
                    engineSel.disabled = false;
                    msg.textContent = res.error === 'disabled'
                        ? t(code, 'popup', 'disabled')
                        : (res.error === 'page not ready' || res.error === 'no active tab'
                            ? t(code, 'popup', 'engine_failed')
                            : (res.error || t(code, 'popup', 'invalid_url')));
                    return;
                }
                msg.classList.add('ok');
                msg.textContent = t(code, 'popup', 'started');
                if (engine !== 'default') {
                    // legacy opens the filename dialog in a new tab; popup can close.
                    busy = false;
                    clearProgress();
                    setTimeout(function () { window.close(); }, 900);
                }
                // default (Script PDF): keep popup open to show real progress + filename dialog on Scribd page.
            });
        }
    });
})();
