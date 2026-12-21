/**
 * Scribd Download - download pipeline (overlay + autopilot)
 * Developed by Tarık Eler (https://github.com/tarikelertarnak)
 *
 * ponytail: kullanıcı hiçbir ara siteyi görmez. Tek sekmede üç aşama:
 *   A scribd.vdownloaders.com/   -> URL yapıştır, gönder
 *   B scribd.vdownloaders.com/vdoc/ -> sayacı atla, Download PDF aynı sekmede aç
 *   C ilide.info/doc-viewer-v2   -> DOWNLOAD FILE tetikle, iframe'den PDF URL al
 * "Orijinal siteyi göster" açıkken otomasyon durur, sağ altta yuvarlak geri-dön ikonu çıkar.
 */

(function () {
  'use strict';

  const isVdl = () => /^https:\/\/scribd\.vdownloaders\.com\//.test(location.href);
  const isVdoc = () => isVdl() && location.pathname.indexOf('/vdoc') === 0;
  const isIlide = () => /^https:\/\/ilide\.info\//.test(location.href);
  if (!isVdl() && !isIlide()) return;

  // Dil: storage > tarayıcı > İngilizce. I18n content script olarak yüklü (manifest).
  let lang = (typeof I18n !== 'undefined' && I18n.resolve)
    ? I18n.resolve(navigator.languages || [navigator.language]) : 'en';
  const t = (key) => (typeof I18n !== 'undefined' && I18n.t)
    ? I18n.t(lang, 'pipeline', key) : key;

  const state = { docUrl: '', docName: 'Scribd_Document', step: 0, url: '' };
  const FLOAT_ICON = '<svg width="22" height="22" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path fill-rule="evenodd" clip-rule="evenodd" d="M7 7.586V1h2v6.586l2.293-2.293 1.414 1.414-4 4-.707.707-.707-.707-4-4 1.414-1.414L7 7.586ZM0 12v-2h2v2a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1v-2h2v2a3 3 0 0 1-3 3H3a3 3 0 0 1-3-3Z" fill="currentColor"/></svg>';

  // ponytail: window.close() kullanıcı açtığı sekmede çalışmaz — background'tan tabs.remove iste.
  function closeTab() {
    try { chrome.runtime.sendMessage({ action: 'close_tab' }, () => {}); } catch (e) {}
    setTimeout(() => { try { window.close(); } catch (e) {} }, 400);
  }

  // ---------- Sağ altta yuvarlak geri-dön ikonu ----------
  // ponytail: shadow DOM — site CSS'i butonu bozmasın. Tıklayınca ayarı kapatıp
  // sayfayı yeniler; pipeline baştan çalışır ve overlay geri gelir.
  function showFloating() {
    if (document.getElementById('sdl-floating-root')) return;
    const host = document.createElement('div');
    host.id = 'sdl-floating-root';
    host.style.cssText = 'position:fixed;right:22px;bottom:22px;z-index:2147483647;';
    const shadow = host.attachShadow({ mode: 'open' });
    const style = document.createElement('style');
    style.textContent = `
      button{width:56px;height:56px;border-radius:50%;border:2px solid rgba(255,255,255,.9);
        background:#098647;color:#fff;display:flex;align-items:center;justify-content:center;
        cursor:pointer;box-shadow:0 6px 18px rgba(0,0,0,.35);transition:transform .15s,filter .15s;
        font-family:system-ui,-apple-system,sans-serif;padding:0}
      button:hover{filter:brightness(1.12);transform:scale(1.06)}
      button:active{transform:scale(.96)}
      .tip{position:absolute;right:0;bottom:64px;white-space:nowrap;background:#0b1220;color:#f8fafc;
        font:12px/1.4 system-ui,sans-serif;padding:7px 10px;border-radius:8px;opacity:0;
        pointer-events:none;transition:opacity .2s;box-shadow:0 4px 14px rgba(0,0,0,.3)}
      button:hover + .tip{opacity:1}`;
    shadow.appendChild(style);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.setAttribute('aria-label', t('floating'));
    btn.title = t('floating');
    btn.innerHTML = FLOAT_ICON;
    const tip = document.createElement('div');
    tip.className = 'tip';
    tip.textContent = t('floating');
    btn.addEventListener('click', () => {
      btn.disabled = true;
      try {
        chrome.storage.local.set({ showOriginal: false, pipelineEnabled: true }, () => {
          try { location.reload(); } catch (e) {}
        });
      } catch (e) { try { location.reload(); } catch (e2) {} }
    });
    shadow.appendChild(btn);
    shadow.appendChild(tip);
    (document.body || document.documentElement).appendChild(host);
  }

  function install() {
    // ponytail: /vdoc sayacını atla — client-side 5-10 sn timer'ı 60 ms'a indir.
    if (isVdoc()) {
      const realSetTimeout = window.setTimeout.bind(window);
      window.setTimeout = function (fn, delay) {
        if (typeof delay === 'number' && delay >= 4000) delay = 60;
        return realSetTimeout(fn, delay);
      };
      const realSetInterval = window.setInterval.bind(window);
      window.setInterval = function (fn, delay) {
        if (typeof delay === 'number' && delay >= 1000) delay = 60;
        return realSetInterval(fn, delay);
      };
    }
    boot();
  }

  // ---------- Overlay ----------
  const C = {
    green: '#098647', greenH: '#0aa556',
    icon: '<svg width="18" height="18" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path fill-rule="evenodd" clip-rule="evenodd" d="M7 7.586V1h2v6.586l2.293-2.293 1.414 1.414-4 4-.707.707-.707-.707-4-4 1.414-1.414L7 7.586ZM0 12v-2h2v2a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1v-2h2v2a3 3 0 0 1-3 3H3a3 3 0 0 1-3-3Z" fill="currentColor"/></svg>'
  };

  function overlay() {
    let el = document.getElementById('sdl-pipeline-root');
    if (el) return el;
    const st = document.createElement('style');
    st.textContent = `
      #sdl-pipeline-root{position:fixed;inset:0;z-index:2147483647;background:radial-gradient(900px 500px at 50% -10%,#1b2743,#0b1220 70%);color:#f8fafc;font:14px/1.5 'Segoe UI',system-ui,-apple-system,sans-serif;display:flex;align-items:center;justify-content:center;padding:20px}
      #sdl-pipeline-root *{box-sizing:border-box}
      .sdl-card{width:min(440px,100%);background:#141d33;border:1px solid rgba(255,255,255,.09);border-radius:16px;padding:28px;box-shadow:0 20px 60px rgba(0,0,0,.5);text-align:center}
      .sdl-logo{display:inline-flex;align-items:center;gap:10px;font-size:21px;font-weight:800;letter-spacing:-.02em;margin-bottom:6px}
      .sdl-logo svg{color:${C.green}}
      .sdl-sub{color:#94a3b8;font-size:12.5px;margin-bottom:22px}
      .sdl-steps{text-align:left;display:flex;flex-direction:column;gap:10px;margin:0 0 20px}
      .sdl-step{display:flex;align-items:center;gap:11px;padding:10px 12px;border-radius:10px;background:#1b2743;border:1px solid transparent;color:#94a3b8;font-size:12.5px;transition:.25s}
      .sdl-step.on{border-color:rgba(9,134,71,.5);color:#f8fafc;background:rgba(9,134,71,.12)}
      .sdl-step.done{color:#86efac}
      .sdl-num{width:22px;height:22px;flex:none;border-radius:50%;background:#334155;color:#fff;display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:800}
      .sdl-step.on .sdl-num,.sdl-step.done .sdl-num{background:${C.green}}
      .sdl-bar{height:5px;background:#334155;border-radius:4px;overflow:hidden;margin-bottom:8px}
      .sdl-bar>i{display:block;height:100%;width:0;background:linear-gradient(90deg,${C.green},#34d399);transition:width .4s}
      .sdl-note{font-size:11px;color:#64748b}
      .sdl-spin{width:26px;height:26px;border:3px solid rgba(255,255,255,.12);border-top-color:${C.green};border-radius:50%;animation:sdl-spin .8s linear infinite;margin:0 auto 16px}
      @keyframes sdl-spin{to{transform:rotate(360deg)}}
      .sdl-fname{width:100%;background:#0b1220;color:#f8fafc;border:1px solid rgba(255,255,255,.12);border-radius:9px;padding:10px 12px;font-size:12.5px;outline:none;margin:10px 0}
      .sdl-fname:focus{border-color:${C.green}}
      .sdl-act{width:100%;border:none;border-radius:9px;padding:11px;font-size:13.5px;font-weight:800;cursor:pointer;background:${C.green};color:#fff;display:flex;align-items:center;justify-content:center;gap:8px}
      .sdl-act:hover{background:${C.greenH}}
      .sdl-act.gray{background:#334155;color:#cbd5e1;margin-top:8px}
      .sdl-err{color:#fca5a5;font-size:12px;margin-top:10px;display:none}
      .sdl-title{font-size:17px;font-weight:800;margin-bottom:4px}
    `;
    document.head.appendChild(st);
    el = document.createElement('div');
    el.id = 'sdl-pipeline-root';
    el.innerHTML = `
      <div class="sdl-card">
        <div class="sdl-spin"></div>
        <div class="sdl-logo">${C.icon} Scribd Download</div>
        <div class="sdl-sub">${esc(t('preparing'))}</div>
        <div class="sdl-steps">
          <div class="sdl-step" data-s="1"><span class="sdl-num">1</span><span>${esc(t('step1'))}</span></div>
          <div class="sdl-step" data-s="2"><span class="sdl-num">2</span><span>${esc(t('step2'))}</span></div>
          <div class="sdl-step" data-s="3"><span class="sdl-num">3</span><span>${esc(t('step3'))}</span></div>
        </div>
        <div class="sdl-bar"><i></i></div>
        <div class="sdl-note">${esc(t('note'))}</div>
        <div class="sdl-err" id="sdl-err"></div>
      </div>`;
    (document.body || document.documentElement).appendChild(el);
    return el;
  }

  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  function showDialog(pdfUrl, suggestedName) {
    const root = overlay();
    const card = root.querySelector('.sdl-card');
    const clean = String(suggestedName || state.docName || 'Scribd_Document').replace(/\.pdf$/i, '').replace(/[_\-]+/g, ' ').trim();
    card.innerHTML = `
      <div class="sdl-logo">${C.icon} Scribd Download</div>
      <div class="sdl-title">${esc(t('dl_title'))}</div>
      <div class="sdl-sub">${esc(t('dl_sub'))}</div>
      <input class="sdl-fname" id="sdl-fname" type="text" value="${esc(clean)}" spellcheck="false" autocomplete="off" aria-label="${esc(t('dl_title'))}">
      <button class="sdl-act" id="sdl-go">${C.icon} ${esc(t('dl_action'))}</button>
      <button class="sdl-act gray" id="sdl-cancel">${esc(t('cancel'))}</button>
      <div class="sdl-err" id="sdl-err"></div>`;
    const input = card.querySelector('#sdl-fname');
    // ponytail: seçim yok — bazı siteler select() sonrası ilk tuşu selection sandığı için
    // yazıyor gibi görünüp değişmiyordu. Imleci sona koy, odağı birkaç kez yeniden kur.
    input.readOnly = false; input.disabled = false;
    try { input.focus({ preventScroll: true }); } catch (e) { input.focus(); }
    try { const n = input.value.length; input.setSelectionRange(n, n); } catch (e) {}
    input.addEventListener('pointerdown', () => { try { input.focus({ preventScroll: true }); } catch (e) {} });
    const refocus = () => { if (document.activeElement !== input) { try { input.focus({ preventScroll: true }); } catch (e) {} } };
    [50, 250, 600].forEach(ms => setTimeout(refocus, ms));
    // ponytail: ilide.info "DOWNLOAD FILE" Bootstrap modal açar ve focus trap kurar;
    // z-index üstte olsa bile klavye o modal'a gider. Modal'i kapat + focus kaçışını yakala.
    const trap = (e) => {
      if (document.activeElement !== input && !card.contains(e.target)) refocus();
    };
    document.addEventListener('focusin', trap, true);
    const closeIlideModal = () => {
      try {
        const modal = document.getElementById('downloadModalCenter');
        if (modal) { modal.classList.remove('show'); modal.style.display = 'none'; }
        document.body.classList.remove('modal-open');
        document.querySelectorAll('.modal-backdrop').forEach(b => b.remove());
        refocus();
      } catch (e) {}
    };
    closeIlideModal();
    [100, 300, 700].forEach(ms => setTimeout(closeIlideModal, ms));
    const cleanup = () => { document.removeEventListener('focusin', trap, true); };
    card.querySelector('#sdl-go').onclick = (ev) => { cleanup();
      const go = ev.currentTarget;
      if (go.disabled) return;
      go.disabled = true; go.style.opacity = '.7'; go.style.cursor = 'default';
      const name = (input.value || '').trim().replace(/[\\/:*?"<>|]/g, '') || 'Scribd_Document';
      const filename = name.toLowerCase().endsWith('.pdf') ? name : name + '.pdf';
      chrome.runtime.sendMessage({ action: 'download_pdf', url: pdfUrl, filename: filename }, (r) => {
        const err = card.querySelector('#sdl-err');
        if (r && r.success) {
          card.innerHTML = `<div class="sdl-logo">${C.icon} Scribd Download</div><div class="sdl-title" style="color:#86efac">${esc(t('done'))}</div><div class="sdl-sub">${esc(filename)}</div><div class="sdl-note" style="margin-top:12px">${esc(t('closing'))}</div>`;
          setTimeout(closeTab, 1200);
        } else {
          go.disabled = false; go.style.opacity = ''; go.style.cursor = '';
          err.style.display = 'block';
          err.textContent = t('err_download') + ((r && r.error) || t('err_unknown'));
        }
      });
    };
    card.querySelector('#sdl-cancel').onclick = () => { cleanup(); closeTab(); };
  }

  function step(n) {
    const root = overlay();
    root.querySelectorAll('.sdl-step').forEach((s) => {
      const k = Number(s.getAttribute('data-s'));
      s.classList.toggle('done', k < n);
      s.classList.toggle('on', k === n);
    });
    const bar = root.querySelector('.sdl-bar > i');
    if (bar) bar.style.width = (n / 3 * 100) + '%';
  }
  function error(msg) {
    const root = overlay();
    const spin = root.querySelector('.sdl-spin');
    if (spin) spin.style.display = 'none';
    const e = root.querySelector('#sdl-err');
    if (e) { e.style.display = 'block'; e.textContent = msg; }
  }

  // ---------- Aşama A: ana sayfa ----------
  function stageA() {
    step(1);
    let tries = 0;
    const timer = setInterval(() => {
      tries++;
      const input = document.getElementById('url') || document.querySelector('input[name="url"]');
      const btn = document.querySelector('button[type="submit"].btn-primary') || document.querySelector('button.btn-primary');
      if (input && btn) {
        clearInterval(timer);
        input.value = state.docUrl;
        input.dispatchEvent(new Event('input', { bubbles: true }));
        setTimeout(() => btn.click(), 120);
      } else if (tries > 120) {
        clearInterval(timer);
        error(t('err_link'));
      }
    }, 250);
  }

  // ---------- Aşama B: /vdoc sayaç + link ----------
  // ponytail: site iki varyant kullanıyor:
  //   eski -> a#btn-download (href ilide.info)
  //   yeni -> <button type=submit class="btn btn-primary">Download PDF</button>
  //           (Turnstile çözülmüş form, POST -> aynı sekmede ilide'ye yönlenir)
  function stageB() {
    step(2);
    let tries = 0, fired = false;
    const fire = (fn) => { if (fired) return; fired = true; clearInterval(timer); step(3); fn(); };
    const timer = setInterval(() => {
      tries++;
      const a = document.getElementById('btn-download');
      if (a && a.href && a.href.indexOf('ilide.info') > -1) {
        state.url = a.href;
        a.setAttribute('target', '_self');
        fire(() => location.replace(a.href));
        return;
      }
      const btn = Array.from(document.querySelectorAll('button.btn-primary,button[type="submit"]'))
        .find(b => /download\s*pdf/i.test((b.innerText || b.value || '')));
      if (btn) {
        const ts = document.querySelector('input[name="cf-turnstile-response"]');
        if (ts && !ts.value && tries < 200) return;
        const form = btn.closest('form');
        if (form) form.setAttribute('target', '_self');
        fire(() => { try { btn.click(); } catch (e) { if (form) form.submit(); } });
        return;
      }
      if (tries > 200) { clearInterval(timer); error(t('err_pdf')); }
    }, 120);
  }

  // ---------- Aşama C: ilide.info ----------
  function stageC() {
    step(3);
    let pdfUrl = '';
    const grab = () => {
      const frames = Array.from(document.querySelectorAll('iframe'));
      for (const f of frames) {
        let src = '';
        try { src = f.src || ''; } catch (e) { continue; }
        const m = src.match(/[?&]file=([^&]+)/);
        if (m) {
          let raw;
          try { raw = decodeURIComponent(m[1]).split('#')[0]; } catch (e) { raw = m[1].split('#')[0]; }
          if (/docdownloadv2-/i.test(raw)) {
            // ponytail: tam iframe URL'si indirilebilir PDF; file= yanında sadece dosya adı.
            pdfUrl = /^https?:\/\//i.test(src) ? src.split('#')[0] : raw;
            return true;
          }
        }
      }
      return false;
    };
    let triggered = false;
    const trigger = () => {
      if (triggered) return;                 // ponytail: tekrar tıklama sayfayı yeniliyor
      const btn = Array.from(document.querySelectorAll('button,a.btn,input[type=submit]'))
        .find(b => /DOWNLOAD FILE/i.test((b.innerText || b.value || '')));
      if (btn) { triggered = true; try { btn.click(); } catch (e) {} }
    };
    setTimeout(trigger, 250);

    let tries = 0;
    const timer = setInterval(() => {
      tries++;
      if (grab() && pdfUrl) { clearInterval(timer); showDialog(pdfUrl, state.docName); return; }
      if (tries === 80 || tries === 160) trigger();
      if (tries > 240) { clearInterval(timer); error(t('err_pdf2')); }
    }, 250);
  }

  function boot() {
    overlay();
    if (isVdoc()) stageB();
    else if (isVdl()) stageA();
    else if (isIlide()) stageC();
  }

  // Tüm tanımlar hazır olduktan sonra storage oku (TDZ güvenli).
  try {
    chrome.storage.local.get(['automationState', 'pipelineEnabled', 'showOriginal', 'language'], (r) => {
      if (r.pipelineEnabled === false) return;                 // master kapalı: hiç dokunma
      if (r.language && typeof I18n !== 'undefined' && I18n.supported.indexOf(r.language) > -1) {
        lang = r.language;                                     // kullanıcı popup'tan seçtiği dil
      }
      if (r.showOriginal === true) { showFloating(); return; } // orijinal site + geri-dön ikonu
      const s = r.automationState || {};
      state.docUrl = s.docUrl || '';
      state.docName = s.docName || 'Scribd_Document.pdf';
      install();
    });
  } catch (e) {}
})();
