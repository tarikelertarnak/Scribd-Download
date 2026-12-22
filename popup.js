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
    var enableToggle = $('enable-plugin');
    var autoToggle = $('auto-update'), checkBtn = $('check-btn'), dlUpdateBtn = $('dl-btn'), updStatus = $('update-status');
    var autoCloseToggle = $('auto-close');
    var engineSel = $('engine-select');
    var code = 'en', lastUpdateState = null, engine = 'default';

    // i18n anahtar eşlemesi: DOM id -> (section, key)
    var map = {
        title: ['popup','title'], subtitle: ['popup','subtitle'],
        'link-title': ['popup','link_download'],
        'enable-label': ['popup','enable'], 'enable-desc': ['popup','enable_desc'],
        'autoclose-label': ['popup','auto_close'], 'autoclose-desc': ['popup','auto_close_desc'],
        'auto-label': ['update','auto_update'], 'auto-desc': ['update','auto_desc'],
        'lang-label': ['popup','language'], 'settings-title': ['popup','settings'],
        'engine-label': ['popup','engine_label'], 'engine-desc': ['popup','engine_desc'],
        'footer-text': ['popup','footer'], 'download-btn-text': ['popup','download_action'],
        'check-btn': ['update','check'], 'dl-btn': ['update','download']
    };

    function render(c) {
        code = c;
        document.documentElement.lang = c;
        document.title = t(c, 'popup', 'title');
        Object.keys(map).forEach(function (id) {
            var el = $(id), pair = map[id];
            if (el) el.textContent = t(c, pair[0], pair[1]);
        });
        urlInput.placeholder = t(c, 'popup', 'url_placeholder');
        if (engineSel) {
            Array.prototype.forEach.call(engineSel.options, function (o) {
                var lbl = (L && L.engineLabel && L.engineLabel[c] && L.engineLabel[c][o.value]) || null;
                if (lbl) o.textContent = (o.value === 'default' ? '⚡ ' : o.value === 'legacy' ? '🔄 ' : '📄 ') + lbl;
            });
            engineSel.value = engine;
            engineSel.disabled = false;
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

    function renderUpdateState(s) {
        lastUpdateState = s;
        if (!s) { updStatus.textContent = t(code,'update','last') + ': —'; dlUpdateBtn.style.display = 'none'; return; }
        if (s.checking) { updStatus.textContent = '…'; return; }
        if (s.error) { updStatus.textContent = t(code,'update','failed') + ': ' + s.error; dlUpdateBtn.style.display = 'none'; return; }
        if (s.hasUpdate) {
            if (s.installError) {
                updStatus.innerHTML = '<span class="pill new">' + t(code,'update','available') + '</span> · <b>' + (s.version || s.latest) + '</b> · ' + t(code,'update','install_failed') + ': ' + s.installError;
                dlUpdateBtn.style.display = '';
            } else if (s.autoDownloaded) {
                // ponytail v2.5: native host ZIP'i indirip kurdu; elle kurulum gerekmiyor.
                updStatus.innerHTML = '<span class="pill new">' + t(code,'update','available') + '</span> · <b>' + (s.version || s.latest) + '</b> · ' + t(code,'update','installing');
                dlUpdateBtn.style.display = 'none';
            } else {
                updStatus.innerHTML = '<span class="pill new">' + t(code,'update','available') + '</span> · ' + t(code,'update','newver') + ' <b>' + (s.version || s.latest) + '</b>';
                dlUpdateBtn.style.display = '';
            }
        } else {
            updStatus.innerHTML = '<span class="pill">' + t(code,'update','uptodate') + '</span> · ' + t(code,'update','current') + ' <b>' + (s.current || '') + '</b>';
            dlUpdateBtn.style.display = 'none';
        }
    }

    chrome.storage.local.get(['language', 'pipelineEnabled', 'autoUpdate', 'autoClose', 'updateState', 'engine'], function (r) {
        enableToggle.checked = r.pipelineEnabled !== false;
        autoToggle.checked = r.autoUpdate !== false;
        if (autoCloseToggle) autoCloseToggle.checked = r.autoClose !== false;
        engine = r.engine || 'default';
        lastUpdateState = r.updateState || null;
        // ponytail: dil YOKSA veya 'auto' ise cihaz dilini kullan (varsayılan).
        var saved = r.language;
        var effective = (saved && saved !== 'auto' && L && L.supported.indexOf(saved) > -1) ? saved : device;
        sel.value = (!saved || saved === 'auto') ? 'auto' : effective;
        render(effective);
        // ponytail: popup açılır açılmaz TAZE kontrol — "kontrol et"e basmadan da
        // güncellemeyi gör. Background storage'a yazdıktan sonra state burada güncellenir.
        if (chrome.runtime && chrome.runtime.sendMessage) {
            chrome.runtime.sendMessage({ action: 'update_check' }, function (s) {
                if (s && !s.checking) renderUpdateState(s);
            });
        }
    });

    sel.addEventListener('change', function () {
        // 'auto' => storage'dan dili sil; her dil çözümleyici cihaz diline düşer.
        if (sel.value === 'auto') chrome.storage.local.remove('language');
        else chrome.storage.local.set({ language: sel.value });
        render(sel.value === 'auto' ? device : sel.value);
    });
    enableToggle.addEventListener('change', function () { chrome.storage.local.set({ pipelineEnabled: enableToggle.checked }); });
    autoToggle.addEventListener('change', function () { chrome.storage.local.set({ autoUpdate: autoToggle.checked }); });
    if (autoCloseToggle) autoCloseToggle.addEventListener('change', function () { chrome.storage.local.set({ autoClose: autoCloseToggle.checked }); });
    if (engineSel) engineSel.addEventListener('change', function () {
        engine = engineSel.value || 'default';
        chrome.storage.local.set({ engine: engine });
    });

    function send(action, cb) {
        if (chrome.runtime && chrome.runtime.sendMessage) chrome.runtime.sendMessage({ action: action }, cb || function () {});
    }
    checkBtn.addEventListener('click', function () {
        updStatus.textContent = '…';
        send('update_check', function (s) { if (s) renderUpdateState(s); });
    });
    dlUpdateBtn.addEventListener('click', function () {
        send('update_download', function (r) { updStatus.textContent = (r && r.success) ? t(code,'update','downloaded') : t(code,'update','failed'); });
    });

    dlBtn.addEventListener('click', function () {
        var raw = (urlInput.value || '').trim();
        var m = raw.match(/(?:doc|document|embeds|read|book|audiobook)\/(\d+)/);
        var isStudocu = /studocu\.(com|vn|id)|studeersnel\.nl/i.test(raw);
        if (!m && !isStudocu) { msg.textContent = t(code, 'popup', 'invalid_url'); return; }
        var slug = raw.split('/').filter(Boolean).pop() || ('Scribd_Document_' + (m ? m[1] : 'studocu'));
        var docName = decodeURIComponent(slug).replace(/[_\-]+/g, ' ').trim() + '.pdf';
        msg.textContent = t(code, 'popup', 'working');
        dlBtn.disabled = true;
        if (chrome.runtime && chrome.runtime.sendMessage) {
            var payload = { action: 'download_engine', engine: isStudocu ? 'studocu' : engine, docUrl: raw, docName: docName };
            chrome.runtime.sendMessage(payload, function (res) {
                if (res && res.success === false) {
                    msg.textContent = res.error || t(code, 'popup', 'invalid_url');
                    dlBtn.disabled = false;
                    return;
                }
                msg.textContent = t(code, 'popup', 'started');
                dlBtn.disabled = false;
                window.close();
            });
        }
    });
})();
