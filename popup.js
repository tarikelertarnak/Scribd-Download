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
    var enableToggle = $('enable-plugin'), paidToggle = $('show-paid'), origToggle = $('show-original');
    var autoToggle = $('auto-update'), checkBtn = $('check-btn'), dlUpdateBtn = $('dl-btn'), updStatus = $('update-status');
    var autoCloseToggle = $('auto-close');
    var code = 'en', lastUpdateState = null;

    // i18n anahtar eşlemesi: DOM id -> (section, key)
    var map = {
        title: ['popup','title'], subtitle: ['popup','subtitle'],
        'link-title': ['popup','link_download'],
        'enable-label': ['popup','enable'], 'enable-desc': ['popup','enable_desc'],
        'paid-label': ['popup','show_paid'], 'paid-desc': ['popup','paid_desc'],
        'orig-label': ['popup','show_original'], 'orig-desc': ['popup','original_desc'],
        'autoclose-label': ['popup','auto_close'], 'autoclose-desc': ['popup','auto_close_desc'],
        'auto-label': ['update','auto_update'], 'auto-desc': ['update','auto_desc'],
        'lang-label': ['popup','language'], 'settings-title': ['popup','settings'],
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
        if (sel.value !== c) sel.value = c;
        renderUpdateState(lastUpdateState);
    }

    // Dil seçenekleri: EN/TR/DE + cihaz dili üstte, sonra diğerleri.
    var device = L ? L.resolve(navigator.languages || [navigator.language]) : 'en';
    var order = ['en', 'tr', 'de', device].filter(function (v, i, a) { return a.indexOf(v) === i; });
    (L ? L.supported : ['en']).forEach(function (c) { if (order.indexOf(c) === -1) order.push(c); });
    var flags = { en: '🇬🇧', tr: '🇹🇷', de: '🇩🇪', es: '🇪🇸', fr: '🇫🇷', it: '🇮🇹', pt: '🇵🇹', ru: '🇷🇺' };
    order.forEach(function (c) {
        var o = document.createElement('option');
        o.value = c;
        o.textContent = (flags[c] ? flags[c] + ' ' : '') + ((L && L.langName && L.langName[c]) ? L.langName[c] : c);
        if (c === device) o.selected = true;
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
            updStatus.innerHTML = '<span class="pill new">' + t(code,'update','available') + '</span> · ' + t(code,'update','newver') + ' <b>' + (s.version || s.latest) + '</b>';
            dlUpdateBtn.style.display = '';
        } else {
            updStatus.innerHTML = '<span class="pill">' + t(code,'update','uptodate') + '</span> · ' + t(code,'update','current') + ' <b>' + (s.current || '') + '</b>';
            dlUpdateBtn.style.display = 'none';
        }
    }

    chrome.storage.local.get(['language', 'showPaid', 'showOriginal', 'pipelineEnabled', 'autoUpdate', 'autoClose', 'downloadFormat', 'updateState'], function (r) {
        paidToggle.checked = !!r.showPaid;
        origToggle.checked = !!r.showOriginal;
        enableToggle.checked = r.pipelineEnabled !== false;
        autoToggle.checked = r.autoUpdate !== false;
        if (autoCloseToggle) autoCloseToggle.checked = r.autoClose !== false;
        lastUpdateState = r.updateState || null;
        render(r.language && L && L.supported.indexOf(r.language) > -1 ? r.language : device);
    });

    sel.addEventListener('change', function () { chrome.storage.local.set({ language: sel.value }); render(sel.value); });
    paidToggle.addEventListener('change', function () { chrome.storage.local.set({ showPaid: paidToggle.checked }); });
    origToggle.addEventListener('change', function () { chrome.storage.local.set({ showOriginal: origToggle.checked }); });
    enableToggle.addEventListener('change', function () { chrome.storage.local.set({ pipelineEnabled: enableToggle.checked }); });
    autoToggle.addEventListener('change', function () { chrome.storage.local.set({ autoUpdate: autoToggle.checked }); });
    if (autoCloseToggle) autoCloseToggle.addEventListener('change', function () { chrome.storage.local.set({ autoClose: autoCloseToggle.checked }); });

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
        if (!m) { msg.textContent = t(code, 'popup', 'invalid_url'); return; }
        var slug = raw.split('/').filter(Boolean).pop() || ('Scribd_Document_' + m[1]);
        var docName = decodeURIComponent(slug).replace(/[_\-]+/g, ' ').trim() + '.pdf';
        msg.textContent = t(code, 'popup', 'working');
        dlBtn.disabled = true;
        if (chrome.runtime && chrome.runtime.sendMessage) {
            chrome.runtime.sendMessage({ action: 'open_external_downloader', docUrl: raw, docName: docName }, function () {
                msg.textContent = t(code, 'popup', 'started');
                dlBtn.disabled = false;
                window.close();
            });
        }
    });
})();
