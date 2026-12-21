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

  // ---------- PDF URL normalleştirme ----------
  // ponytail: iframe src bazen "doc-viewer-v2?file=x.pdf" gibi göreli; bu yüzden hem
  // iframe.src (mutlak) hem file= parametresi denenir. Sadece gerçekten PDF/doc dosyası
  // kabul edilir — .htm/.html sayfa URL'leri reddedilir (yanlış format indirmesini önler).
  function isDocUrl(u) { return /^https?:\/\//i.test(u) && /docdownloadv2|\.pdf(\?|#|$)/i.test(u) && !/\.html?(\?|#|$)/i.test(u); }
  function normalizePdfUrl(src) {
    try {
      const abs = /^https?:\/\//i.test(src) ? src : new URL(src, location.href).href;
      const m = abs.match(/[?&]file=([^&]+)/);
      if (m) {
        let raw = m[1];
        try { raw = decodeURIComponent(raw).split('#')[0]; } catch (e) { raw = raw.split('#')[0]; }
        if (isDocUrl(raw)) return raw;
        if (/docdownloadv2-/i.test(raw)) return new URL(raw, abs).href.split('#')[0];
      }
      if (isDocUrl(abs)) return abs.split('#')[0];
      return null;
    } catch (e) { return null; }
  }
  const FLOAT_ICON = '<svg width="22" height="22" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path fill-rule="evenodd" clip-rule="evenodd" d="M7 7.586V1h2v6.586l2.293-2.293 1.414 1.414-4 4-.707.707-.707-.707-4-4 1.414-1.414L7 7.586ZM0 12v-2h2v2a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1v-2h2v2a3 3 0 0 1-3 3H3a3 3 0 0 1-3-3Z" fill="currentColor"/></svg>';

  // ponytail: window.close() kullanıcı açtığı sekmede çalışmaz — background'tan tabs.remove iste.
  function closeTab() {
    try { chrome.runtime.sendMessage({ action: 'close_tab' }, () => {}); } catch (e) {}
    setTimeout(() => { try { window.close(); } catch (e) {} }, 400);
  }

  // ---------- Sağ altta yuvarlak geri-dön ikonu ----------
  // ponytail v2.1.6: KÖK DÖNÜŞ — pipeline'da location.reload() HİÇ YOK.
  // Yenileme döngüsünün sebebi buydu: "orijinal siteyi göster" ayarı sayfayı yeniler,
  // pipeline baştan başlar, Aşama 3'e takılıp tekrar yeniler. Şimdi sadece DOM gizle/göster.
  function showFloating(onRestore) {
    let host = document.getElementById('sdl-floating-root');
    if (host) { host.remove(); }
    host = document.createElement('div');
    host.id = 'sdl-floating-root';
    // ponytail v2.1.7: yuvarlak ikon artık SÜRÜKLENEBİLİR — konum right/bottom
    // değişkenlerini pointer hareketiyle güncelliyoruz; tıklama hâlâ geri açar.
    let right = 22, bottom = 22;
    const place = () => { host.style.cssText = 'position:fixed;right:' + right + 'px;bottom:' + bottom + 'px;z-index:2147483647;'; };
    place();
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
    let dragged = false;
    btn.addEventListener('pointerdown', (ev) => {
      if (ev.isPrimary === false) return;
      dragged = false;
      const sx = ev.clientX, sy = ev.clientY, sr = right, sb = bottom;
      const move = (e2) => {
        const dx = e2.clientX - sx, dy = e2.clientY - sy;
        if (Math.abs(dx) > 6 || Math.abs(dy) > 6) {
          dragged = true;
          right = Math.max(4, Math.min(window.innerWidth - 60, sr - dx));
          bottom = Math.max(4, Math.min(window.innerHeight - 60, sb - dy));
          place();
        }
      };
      const up = () => {
        window.removeEventListener('pointermove', move);
        window.removeEventListener('pointerup', up);
      };
      window.addEventListener('pointermove', move);
      window.addEventListener('pointerup', up);
    });
    btn.addEventListener('click', () => {
      if (dragged) { dragged = false; return; }   // sürükleme sonrası tıklama geri açmasın
      btn.disabled = true;
      host.remove();
      if (typeof onRestore === 'function') onRestore();
    });
    shadow.appendChild(btn);
    shadow.appendChild(tip);
    (document.body || document.documentElement).appendChild(host);
  }

  // Overlay'ı küçült: sadece gizle + floating ikon. SAYFA YENİLENMEZ.
  function minimizeOverlay() {
    const root = document.getElementById('sdl-pipeline-root');
    if (root) root.style.display = 'none';
    showFloating(restoreOverlay);
  }
  function restoreOverlay() {
    const root = document.getElementById('sdl-pipeline-root');
    if (root) root.style.display = 'flex';
  }
  // ponytail v2.1.6: "orijinal siteyi göster"AYARI TAMAMEN KALDIRILDI — reload'un
  // SON kaynağıydı. Küçült/geri-aç zaten aynı sayfada çalışır; hiç yenileme yok.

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
      /* ponytail v2.1.7: tutamaç = KARTIN SAĞ ÜSTÜNDE tanıdık minimize çizgisi (—).
         Uygulama pencerelerindeki "küçült" ikonu gibi; tıkla/sürükle = küçült. */
      .sdl-grip{position:absolute;top:10px;right:12px;width:22px;height:22px;display:flex;align-items:center;justify-content:center;border-radius:6px;cursor:pointer;user-select:none;transition:background .15s}
      .sdl-grip::after{content:'';display:block;width:11px;height:1.5px;background:rgba(255,255,255,.55);border-radius:1px;transition:background .15s}
      .sdl-grip:hover{background:rgba(255,255,255,.1)}
      .sdl-grip:hover::after{background:#fff}
      .sdl-card{position:relative}
      .sdl-note{font-size:11px;color:#64748b;text-align:center}
      .sdl-spin{width:26px;height:26px;border:3px solid rgba(255,255,255,.12);border-top-color:${C.green};border-radius:50%;animation:sdl-spin .8s linear infinite;margin:0 auto 16px}
      @keyframes sdl-spin{to{transform:rotate(360deg)}}
      .sdl-name-row{display:flex;gap:8px;margin:10px 0}
      .sdl-fname{flex:1;min-width:0;background:#0b1220;color:#f8fafc;border:1px solid rgba(255,255,255,.12);border-radius:9px;padding:10px 12px;font-size:12.5px;outline:none}
      .sdl-fname:focus{border-color:${C.green}}
      .sdl-fmt-static{width:52px;flex:none;display:flex;align-items:center;justify-content:center;background:#1b2743;color:#86efac;border:1px solid rgba(9,134,71,.4);border-radius:9px;padding:10px 8px;font-size:12.5px;font-weight:800;letter-spacing:.03em}
      .sdl-progress{display:flex;align-items:center;justify-content:center;gap:8px;margin-top:10px;color:#86efac;font-size:12.5px;font-weight:600}
      .sdl-dot{width:9px;height:9px;border-radius:50%;background:#34d399;animation:sdl-pulse .8s ease-in-out infinite}
      @keyframes sdl-pulse{0%,100%{opacity:.35;transform:scale(.8)}50%{opacity:1;transform:scale(1.15)}}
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
        <div class="sdl-grip" id="sdl-grip" role="button" tabindex="0" aria-label="${esc(t('minimize'))}" title="${esc(t('minimize'))}"></div>
        <div class="sdl-spin"></div>
        <div class="sdl-logo">${C.icon} Scribd Download</div>
        <div class="sdl-sub">${esc(t('preparing'))}</div>
        <div class="sdl-steps">
          <div class="sdl-step" data-s="1"><span class="sdl-num">1</span><span>${esc(t('step1'))}</span></div>
          <div class="sdl-step" data-s="2"><span class="sdl-num">2</span><span>${esc(t('step2'))}</span></div>
          <div class="sdl-step" data-s="3"><span class="sdl-num">3</span><span>${esc(t('step3'))}</span></div>
        </div>
        <div class="sdl-bar"><i></i></div>
        <div class="sdl-err" id="sdl-err"></div>
      </div>`;
    (document.body || document.documentElement).appendChild(el);
    // Tıklayınca veya sürükleyince küçül: overlay gizlenir, sağ alta yuvarlak ikon kalır.
    bindGrip(el.querySelector('#sdl-grip'));
    return el;
  }

  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  // ponytail v2.1.7: FORMAT KALDIRILDI — kaynak zaten PDF, DOCX/TXT sadece uzantı
  // değiştiriyordu (gerçek dönüşüm yok). Artık program HER ZAMAN PDF indirir.
  function showDialog(pdfUrl, suggestedName) {
    const root = overlay();
    const card = root.querySelector('.sdl-card');
    const clean = String(suggestedName || state.docName || 'Scribd_Document')
      .replace(/\.(pdf|docx|txt|htm|html)$/i, '').replace(/[_\-]+/g, ' ').trim();
    card.innerHTML = `
      <div class="sdl-grip" id="sdl-grip" role="button" tabindex="0" aria-label="${esc(t('minimize'))}" title="${esc(t('minimize'))}"></div>
      <div class="sdl-logo">${C.icon} Scribd Download</div>
      <div class="sdl-title">${esc(t('dl_title'))}</div>
      <div class="sdl-sub">${esc(t('dl_sub'))}</div>
      <div class="sdl-name-row">
        <input class="sdl-fname" id="sdl-fname" type="text" value="${esc(clean)}" spellcheck="false" autocomplete="off" aria-label="${esc(t('dl_title'))}">
        <span class="sdl-fmt-static">PDF</span>
      </div>
      <button class="sdl-act" id="sdl-go">${C.icon} ${esc(t('dl_action'))}</button>
      <button class="sdl-act gray" id="sdl-cancel">${esc(t('cancel'))}</button>
      <div class="sdl-progress" id="sdl-progress" style="display:none"><span class="sdl-dot"></span>${esc(t('downloading'))}</div>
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
    bindGrip(card.querySelector('#sdl-grip'), cleanup);
    card.querySelector('#sdl-go').onclick = (ev) => { cleanup();
      const go = ev.currentTarget;
      if (go.disabled) return;
      go.disabled = true; go.style.opacity = '.7'; go.style.cursor = 'default';
      // ponytail: her basışta anında geri bildirim — kullanıcı "bastım mı?" diye beklemesin.
      const prog = card.querySelector('#sdl-progress');
      if (prog) prog.style.display = 'flex';
      const ext = 'pdf';
      const base = (input.value || '').trim().replace(/[\\/:*?"<>|]/g, '')
        .replace(/\.(pdf|docx|txt|htm|html)$/i, '') || 'Scribd_Document';
      const filename = base + '.pdf';
      chrome.runtime.sendMessage({ action: 'download_pdf', url: pdfUrl, filename: filename, format: 'pdf' }, (r) => {
        const err = card.querySelector('#sdl-err');
        if (prog) prog.style.display = 'none';
        if (r && r.success) {
          card.innerHTML = `<div class="sdl-logo">${C.icon} Scribd Download</div><div class="sdl-title" style="color:#86efac">${esc(t('done'))}</div><div class="sdl-sub">${esc(filename)}</div><div class="sdl-note" style="margin-top:12px">${esc(t('closing'))}</div>`;
          if (state.autoClose !== false) setTimeout(closeTab, 1200);
        } else {
          go.disabled = false; go.style.opacity = ''; go.style.cursor = '';
          err.style.display = 'block';
          err.textContent = t('err_download') + ((r && r.error) || t('err_unknown'));
        }
      });
    };
    card.querySelector('#sdl-cancel').onclick = () => { cleanup(); if (state.autoClose !== false) closeTab(); };
  }

  // ponytail v2.1.5: overlay ve dialog ortak tutamaca davranışı — tıkla veya sürükle = küçült.
  function bindGrip(grip, onCleanup) {
    if (!grip) return;
    grip.addEventListener('click', () => { if (onCleanup) onCleanup(); minimizeOverlay(); });
    grip.addEventListener('pointerdown', (ev) => {
      if (ev.isPrimary === false) return;
      const sx = ev.clientX, sy = ev.clientY;
      const move = (e2) => {
        if (Math.abs(e2.clientX - sx) > 12 || Math.abs(e2.clientY - sy) > 12) {
          detach(); if (onCleanup) onCleanup(); minimizeOverlay();
        }
      };
      const detach = () => {
        window.removeEventListener('pointermove', move);
        window.removeEventListener('pointerup', detach);
      };
      window.addEventListener('pointermove', move);
      window.addEventListener('pointerup', detach);
    });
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
  // ponytail: "DOWNLOAD FILE" bazen window.open(yeni sekme) ile PDF URL açar; bazen iframe
  // yükler. İkisini de yakalarız. Kritik: butonu SADECE bir kez tıklarız — tekrar tıklama
  // siteyi yenilertir ve döngüye girer. URL gelmezse yenileme YAPMAZ, sadece hata gösteririz.
  function stageC() {
    step(3);
    let pdfUrl = '';
    let done = false;
    // ponytail v2.1.6: PDF URL gelir gelmez SAYFAYI DONDUR — ilide arka planda
    // form submit / location değişimi / iframe reload denese bile yenileme olmaz.
    const freezePage = () => {
      try { window.stop && window.stop(); } catch (e) {}
      try {
        document.querySelectorAll('form').forEach(f => {
          f.setAttribute('onsubmit', 'return false');
          f.onsubmit = (e) => { e.preventDefault(); e.stopPropagation(); };
        });
        document.querySelectorAll('a[href]').forEach(a => {
          a.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); }, true);
        });
        document.querySelectorAll('button,input[type=submit]').forEach(b => {
          b.disabled = true;
        });
      } catch (e) {}
    };
    const finish = (url) => {
      if (done || !isDocUrl(url)) return;
      done = true; pdfUrl = url;
      try { window.open && window.open.__sdlRestore && window.open.__sdlRestore(); } catch (e) {}
      freezePage();
      showDialog(pdfUrl, state.docName);
    };

    // 1) window.open yakalama: yeni sekmede PDF URL açılırsa doğrudan yakala, kapat.
    try {
      const realOpen = window.open.bind(window);
      window.open = function (u) {
        const s = String(u || '');
        const norm = normalizePdfUrl(s);
        if (norm) { finish(norm); return null; }   // yeni sekme açma, biz hallederiz
        return realOpen.apply(window, arguments);
      };
      window.open.__sdlRestore = () => { try { window.open = realOpen; } catch (e) {} };
    } catch (e) {}

    // 2) iframe tarama: mutlak src + file= parametresi, sadece gerçek PDF/doc URL.
    const grab = () => {
      const frames = Array.from(document.querySelectorAll('iframe'));
      for (const f of frames) {
        let src = '';
        try { src = f.src || ''; } catch (e) { continue; }
        const norm = normalizePdfUrl(src);
        if (norm) { finish(norm); return true; }
      }
      return false;
    };

    // ponytail v2.1.6 — YENİ YOL / KÖK ÇÖZÜM:
    // Canlı kanıtta ilide sayfasındaki iframe src ZATEN tam PDF URL'sini taşıyor.
    // Yani "DOWNLOAD FILE" butonuna BASMAK GEREKSİZ — o buton form submit edip
    // sayfayı yeniliyor (döngünün ta kendisi). Önce iframe'i izle, URL gelirse
    // butona hiç dokunma. Buton yalnızca iframe geç gelirse SON ÇARE devreye girer,
    // o zaman da submit'i tamamen kapatıp window.open yakalamasına bırakırız.
    let triggered = false;
    const trigger = () => {
      if (triggered || done) return;
      if (grab()) return;                 // iframe zaten URL verdi — butona basma!
      const btn = Array.from(document.querySelectorAll('button,a.btn,input[type=submit]'))
        .find(b => /DOWNLOAD FILE/i.test((b.innerText || b.value || '')));
      if (!btn) return;
      triggered = true;
      const form = btn.closest('form');
      if (form) {
        form.setAttribute('target', '_blank');
        form.setAttribute('onsubmit', 'return false');
        try { form.onsubmit = (e) => { e.preventDefault(); e.stopPropagation(); }; } catch (e) {}
      }
      // window.open yakalayıcı PDF URL'yi alır; butonun kendi navigasyonunu engelle.
      btn.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); }, true);
      try { btn.click(); } catch (e) {}
    };

    let tries = 0;
    const timer = setInterval(() => {
      tries++;
      if (done) { clearInterval(timer); return; }
      if (grab()) { clearInterval(timer); return; }   // iframe URL'si -> buton hiç basılmaz
      // İlk 800 ms butona basma: iframe'in yüklenmesine bekle (döngüyü önler).
      if (tries === 4) trigger();
      // Tekrar tıklama YOK. 200 deneme sonunda sadece net hata, YENİLEME YOK.
      if (tries > 200) { clearInterval(timer); if (!done) error(t('err_pdf2')); }
    }, 200);
  }

  function boot() {
    overlay();
    if (isVdoc()) stageB();
    else if (isVdl()) stageA();
    else if (isIlide()) stageC();
  }

  // Tüm tanımlar hazır olduktan sonra storage oku (TDZ güvenli).
  try {
    chrome.storage.local.get(['automationState', 'pipelineEnabled', 'language', 'autoClose'], (r) => {
      if (r.pipelineEnabled === false) return;                 // master kapalı: hiç dokunma
      if (r.language && typeof I18n !== 'undefined' && I18n.supported.indexOf(r.language) > -1) {
        lang = r.language;                                     // kullanıcı popup'tan seçtiği dil
      }
      state.autoClose = r.autoClose !== false;                 // varsayılan açık
      const s = r.automationState || {};
      state.docUrl = s.docUrl || '';
      state.docName = s.docName || 'Scribd_Document.pdf';
      install();
    });
  } catch (e) {}
})();
