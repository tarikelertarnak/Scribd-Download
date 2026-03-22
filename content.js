/**
 * Scribd Download
 * %100 Original Professional Logic & Turkish/English Localization
 * Developed by Tarık Eler (https://github.com/TARIKTR1099)
 */

const AppState = {
  currentDocId: null,
  isProcessing: false,
  cachedName: null,
  cachedUrl: null,
  language: 'en'
};

const Utils = {
  getDocumentId: () => {
    try {
      const url = window.location.href;
      let match = url.match(/(?:doc|document|embeds|read|book|audiobook)\/(\d+)/);
      if (match) return match[1];
      const iosUrl = document.querySelector('meta[property="al:ios:url"]');
      if (iosUrl) {
        match = iosUrl.content.match(/scribd:\/\/doc\/(\d+)/);
        if (match) return match[1];
      }
      return null;
    } catch (e) { return null; }
  },
  isScribdHost: () => window.location.hostname.includes('scribd.com'),
  isEmbedView: () => window.location.href.includes('/embeds/'),
  countPages: () => document.querySelectorAll("div.outer_page_container div[id^='outer_page_']").length,
  sendMessageAsync: (msg) => new Promise(resolve => {
    try {
      chrome.runtime.sendMessage(msg, response => resolve(response || {}));
    } catch (e) { resolve({ success: false, error: e.message }); }
  }),
  getJsPDF: () => {
    if (window.jspdf?.jsPDF) return window.jspdf.jsPDF;
    if (globalThis.jspdf?.jsPDF) return globalThis.jspdf.jsPDF;
    if (typeof window.jsPDF === 'function') return window.jsPDF;
    return null;
  },
  getCleanFilename: () => {
    try {
      if (AppState.cachedName) return AppState.cachedName;

      // Priority: Specific e2e tag -> CSS Class -> Doc title attribute -> window.title
      const selectors = ['[data-e2e="doc_page_title"]', '.document_title', '[data-document-title]', '.title', 'h1'];
      let foundName = "";

      for (const sel of selectors) {
        const el = document.querySelector(sel);
        if (el) {
          foundName = el.innerText || el.getAttribute('data-document-title') || el.content || "";
          if (foundName.trim() && foundName.trim() !== "Scribd") break;
        }
      }

      if (!foundName || foundName.trim() === "Scribd") {
        foundName = document.title.replace(/\| Scribd/gi, "").replace(/ - Scribd/gi, "").replace(/Scribd/gi, "").trim();
      }

      if (!foundName || foundName === "Scribd") {
        return "Scribd_Document_" + Date.now();
      }

      return Utils.sanitize(foundName);
    } catch (e) {
      return "Scribd_Document_" + Date.now();
    }
  },

  sanitize: (name) => {
    return name.replace(/[\r\n]+/g, ' ')
      .replace(/[^a-zA-Z0-9\s\-_\u00C0-\u00FF]/g, '')
      .trim()
      .replace(/\s+/g, '_'); // Use underscore (_) as requested
  },

  loadDocData: (id) => {
    return new Promise(resolve => {
      chrome.storage.local.get([`doc_${id}`, `url_${id}`], (result) => {
        resolve({ name: result[`doc_${id}`] || null, fullUrl: result[`url_${id}`] || null });
      });
    });
  }
};

const PDFHandler = {
  init: () => {
    const JsPDF = Utils.getJsPDF();
    if (!JsPDF) throw new Error("PDF Library missing.");
    const doc = new JsPDF({ orientation: 'p', unit: 'pt', format: 'a4', compress: true });
    doc.deletePage(1);
    return doc;
  },
  addPageFromCanvas: (doc, dataUrl, rect) => {
    return new Promise((resolve) => {
      const sw = rect.width; const sh = rect.height;
      doc.addPage([sw, sh]);
      let format = dataUrl.startsWith('data:image/png') ? 'PNG' : 'JPEG';
      doc.addImage(dataUrl, format, 0, 0, sw, sh, undefined, 'FAST');
      resolve();
    });
  }
};

async function executeHQScan(mode = 'native') {
  if (AppState.isProcessing) return;
  AppState.isProcessing = true;
  AppState.activeMode = mode;
  
  const T_STATES = window.I18n[AppState.language]?.overlay?.states;
  const overlay = document.getElementById('sdl-overlay');
  
  const applyZoom = (level) => { document.documentElement.style.zoom = level; };
  const resetZoom = () => { document.documentElement.style.zoom = ''; };

  const openSWKeepalive = () => {
    try {
      const port = chrome.runtime.connect({ name: 'spd-keepalive' });
      const interval = setInterval(() => {
        try { port.postMessage('ping'); }
        catch (_) { clearInterval(interval); }
      }, 20000);
      port.onDisconnect.addListener(() => clearInterval(interval));
      return port;
    } catch (e) { return null; }
  };

  const ensureVisible = async () => {
    if (!document.hidden) return;
    Interface.updateState('loading', AppState.language === 'tr' ? '⚠️ DURAKLATILDI - Sekmeye Dön!' : '⚠️ PAUSED - Back to Tab!');
    await new Promise(resolve => {
      const h = () => { if (!document.hidden) { document.removeEventListener('visibilitychange', h); resolve(); } };
      document.addEventListener('visibilitychange', h);
    });
    await new Promise(r => setTimeout(r, 600));
  };

  const keepalivePort = openSWKeepalive();

  const styleEl = document.createElement('style');
  styleEl.id = 'spd-clean-style';
  styleEl.innerHTML = `
    .toolbar_drop, .global_header, .mobile_overlay, #scribd_c_wrapper, .promo_banner, .page_counter, .page_control, .floating_elements, 
    [class*="pageNumber"], [class*="PageNumber"], ._1L_7nI, ._3m5S_z, .Scribd-module_pageNumber_1H_7n, .Scribd-module_pageNumber_-Xf-At 
    { display: none !important; visibility: hidden !important; opacity: 0 !important; } 
    .document_scroller { overflow: hidden !important; padding: 0 !important; margin: 0 !important; } 
    .outer_page_container { margin: 0 auto !important; padding: 0 !important; border: none !important; box-shadow: none !important; } 
    body { background: #fff !important; overflow: hidden !important; }
  `;
  document.head.appendChild(styleEl);

  const pages = document.querySelectorAll("div.outer_page_container div[id^='outer_page_']");
  const pdf = PDFHandler.init();
  let finalFilename = document.getElementById('sdl-final-name')?.value || "Scribd_Document.pdf";
  if (!finalFilename.toLowerCase().endsWith('.pdf')) finalFilename += ".pdf";
  
  try {
    Interface.updateState('loading', T_STATES.loading);
    for (let i = 0; i < pages.length; i++) {
        const total = pages.length;
        const page = pages[i];
        
        resetZoom();
        page.scrollIntoView({ behavior: 'instant', block: 'start' });
        await new Promise(r => setTimeout(r, 900));

        const vh = window.innerHeight;
        const dpr = window.devicePixelRatio || 1;
        const rect = page.getBoundingClientRect();
        let pageW = rect.width;
        let pageH = rect.height;

        const zoomRatio = Math.min(1.0, (vh * 0.95) / pageH);
        const needsZoom = zoomRatio < 1.0;
        
        if (overlay && mode !== 'native') overlay.style.display = 'none';
        await ensureVisible();

        let dataUrl = null;
        let currentMode = mode;

        if (currentMode === 'native') {
            const imgEls = Array.from(page.querySelectorAll('img.absimg, img[src*="html.scribdassets"], img.orig_image'))
                .filter(img => img.getBoundingClientRect().width > 50 && img.getBoundingClientRect().height > 50);

            if (imgEls.length === 1 && imgEls[0].src && imgEls[0].src.startsWith('http')) {
                const req = await Utils.sendMessageAsync({ action: 'fetch_image', url: imgEls[0].src });
                if (req.success && req.data) {
                    dataUrl = req.data;
                    const tmpImg = new Image();
                    await new Promise(r => { tmpImg.onload = r; tmpImg.onerror = r; tmpImg.src = dataUrl; });
                    if (tmpImg.width > 0) { pageW = tmpImg.width; pageH = tmpImg.height; }
                }
            } else if (imgEls.length > 1) {
                // Multi-part image detected, fallback to fit/screenshot for this page
                currentMode = 'fit';
            }
        }

        if (!dataUrl || currentMode === 'fit') {
            if (needsZoom) {
                applyZoom(zoomRatio);
                await new Promise(r => setTimeout(r, 400));
                page.scrollIntoView({ behavior: 'instant', block: 'start' });
                await new Promise(r => setTimeout(r, 200));
            }
            const res = await Utils.sendMessageAsync({ action: 'capture_tab' });
            if (res.success && res.image) {
                const freshRect = page.getBoundingClientRect();
                const canvas = document.createElement('canvas');
                canvas.width = Math.round(freshRect.width * dpr); canvas.height = Math.round(freshRect.height * dpr);
                const ctx = canvas.getContext('2d');
                await new Promise(resolve => {
                    const img = new Image();
                    img.onload = () => {
                        ctx.drawImage(img, Math.round(freshRect.left * dpr), Math.round(Math.max(0, freshRect.top) * dpr), Math.round(freshRect.width * dpr), Math.round(freshRect.height * dpr), 0, 0, canvas.width, canvas.height);
                        resolve();
                    };
                    img.src = res.image;
                });
                dataUrl = canvas.toDataURL('image/png');
            }
            if (needsZoom) resetZoom();
        }

        if (overlay) overlay.style.display = 'flex';
        
        if (dataUrl) {
            await PDFHandler.addPageFromCanvas(pdf, dataUrl, { width: pageW, height: pageH });
        }
        
        Interface.updateProgress(Math.round(((i + 1) / total) * 100), `${i + 1}/${total}`);
    }

    Interface.updateState('saving', T_STATES.saving);
    const b64 = pdf.output('datauristring');
    await Utils.sendMessageAsync({ action: 'download_pdf', url: b64, filename: finalFilename });
    Interface.updateState('success', T_STATES.success);
    
  } catch (e) {
      Interface.updateState('error', T_STATES.error + e.message);
  } finally {
      keepalivePort?.disconnect();
      setTimeout(() => { if (overlay) overlay.remove(); AppState.isProcessing = false; }, 4000);
      document.getElementById('spd-clean-style')?.remove();
      resetZoom();
  }
}

function hijackDownloadButton() {
  const originalBtn = document.querySelector('[data-e2e="multi-format-download-button"]');
  if (!originalBtn || originalBtn.dataset.modified) return;
  originalBtn.dataset.modified = "true";

  const textSpan = originalBtn.querySelector('span:not(.Icon-module_wrapper_LUeQrI)');
  if (textSpan) textSpan.innerText = AppState.language === 'tr' ? "Paralı İndir" : "Paid Download";

  const shadowHost = document.createElement('div');
  shadowHost.id = "sdl-shadow-host";
  shadowHost.style.cssText = "display:inline-block; vertical-align:middle; margin-left:12px;";
  const shadow = shadowHost.attachShadow({mode: 'closed'});
  const ourBtn = document.createElement('div');
  ourBtn.innerText = AppState.language === 'tr' ? "İndir" : "Download";
  ourBtn.style.cssText = `display: inline-flex; align-items: center; justify-content: center; background: linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%); color: white; padding: 0 20px; height: 40px; border-radius: 8px; font-size: 14px; font-weight: 700; cursor: pointer; font-family: system-ui, -apple-system, sans-serif; box-shadow: 0 4px 10px rgba(37, 99, 235, 0.4); transition: all 0.2s; user-select: none; text-transform: none;`;
  ourBtn.onmouseenter = () => { ourBtn.style.filter = "brightness(1.1)"; ourBtn.style.transform = "translateY(-1px)"; };
  ourBtn.onmouseleave = () => { ourBtn.style.filter = "brightness(1)"; ourBtn.style.transform = "translateY(0)"; };
  ourBtn.onclick = (e) => { e.preventDefault(); e.stopPropagation(); Interface.render(true); };
  shadow.appendChild(ourBtn);
  const wrapper = originalBtn.closest('.DropdownMenu-module_wrapper_-3wi4F') || originalBtn;
  if (wrapper.parentNode) wrapper.parentNode.insertBefore(shadowHost, wrapper.nextSibling);
}

const Interface = {
  render: async (forceRedirect = false) => {
    if (document.getElementById('sdl-overlay')) return;
    const docId = Utils.getDocumentId();
    if (!docId) return;
    const browserLang = navigator.language.slice(0, 2);
    AppState.language = (browserLang === 'tr') ? 'tr' : 'en';

    if (!Utils.isEmbedView() && forceRedirect) {
        const docName = Utils.getCleanFilename();
        const docUrl = window.location.href;
        const data = {};
        data[`doc_${docId}`] = docName;
        data[`url_${docId}`] = docUrl; // Consistent with loadDocData
        data[`return_url`] = docUrl;
        chrome.storage.local.set(data, () => {
            window.location.href = `https://www.scribd.com/embeds/${docId}/content?start_page=1&view_mode=scroll&access_key=key-1`;
        });
        return;
    }
    Interface.draw(docId);
  },

  draw: async (docId) => {
    if (!Utils.isEmbedView()) return;
    const stored = await Utils.loadDocData(docId);
    let docName = stored.name || Utils.getCleanFilename();
    const docUrl = stored.fullUrl;
    if (!docName.toLowerCase().endsWith('.pdf')) docName += ".pdf";

    const T = window.I18n[AppState.language].overlay;
    const overlay = document.createElement('div');
    overlay.id = 'sdl-overlay';
    overlay.style.cssText = `position:fixed; bottom:24px; right:24px; z-index:99999; width:333px; font-family:system-ui, -apple-system, sans-serif;`;
    
    overlay.innerHTML = `
        <div class="sdl-card sdl-glass">
            <div class="sdl-header">
                <span class="sdl-brand">${T.title}</span>
                <button class="sdl-close">×</button>
            </div>
            <div class="sdl-info-grid">
                <div class="sdl-row"><span class="sdl-label">${T.id}</span><span class="sdl-value">${docId}</span></div>
                <div class="sdl-row">
                    <span class="sdl-label">${T.file}</span>
                    <input type="text" id="sdl-final-name" value="${docName}" class="sdl-input" style="width:100%; font-size:12px;">
                </div>
                <div class="sdl-row"><span class="sdl-label">${T.pages}</span><span class="sdl-value">${Utils.countPages()}</span></div>
            </div>
            <div class="sdl-progress-track"><div id="sdl-progress-fill"></div></div>
            <div class="sdl-actions">
                <!-- Extract from Server (Native) -->
                <button id="sdl-hq-native-btn" class="sdl-btn sdl-btn-primary sdl-btn-twoline" style="margin-bottom:8px; background: linear-gradient(135deg, #8b5cf6 0%, #6d28d9 100%);">
                    <div class="sdl-btn-body"><span class="sdl-btn-title">${T.hq_native_btn}</span><span class="sdl-btn-sub">${T.hq_native_sub}</span></div>
                    <span class="sdl-badge safe" style="background:rgba(255,255,255,0.2);">${T.hq_native_badge}</span>
                </button>
                <!-- Standard Scan (Fit) -->
                <button id="sdl-hq-fit-btn" class="sdl-btn sdl-btn-fit sdl-btn-twoline" style="margin-bottom:12px;">
                    <div class="sdl-btn-body"><span class="sdl-btn-title">${T.hq_fit_btn}</span><span class="sdl-btn-sub">${T.hq_fit_sub}</span></div>
                    <span class="sdl-badge safe">${T.hq_fit_badge}</span>
                </button>
                <div style="height:1px; background:rgba(255,255,255,0.1); margin:8px 0;"></div>
                <button id="bridge-direct-btn" class="sdl-btn sdl-btn-vector">
                  <span>${T.vec_btn}</span>
                  <span class="sdl-badge beta">${T.vec_badge}</span>
                </button>
            </div>
            <div style="text-align:center; padding-top:12px; font-size:10px; opacity:0.8; color:rgba(255,255,255,0.7);">
                ${T.credit} • <a href="https://github.com/TARIKTR1099" target="_blank" style="color:white; text-decoration:none; font-weight:600;">GitHub</a>
            </div>
        </div>
    `;

    document.body.appendChild(overlay);
    overlay.querySelector('.sdl-close').onclick = () => overlay.remove();
    
    document.getElementById('sdl-hq-native-btn').onclick = () => { 
        document.getElementById('sdl-hq-native-btn').classList.add('sdl-scanning'); 
        executeHQScan('native'); 
    };
    document.getElementById('sdl-hq-fit-btn').onclick = () => { 
        document.getElementById('sdl-hq-fit-btn').classList.add('sdl-scanning'); 
        executeHQScan('fit'); 
    };
    
    document.getElementById('bridge-direct-btn').onclick = () => {
        const inputVal = document.getElementById('sdl-final-name').value;
        let targetUrl = docUrl;
        if (!targetUrl) {
            const slug = Utils.sanitize(inputVal).replace(/_/g, '-').toLowerCase();
            targetUrl = `https://www.scribd.com/document/${docId}/${slug}`;
        }
        chrome.runtime.sendMessage({ action: "open_external_downloader", docUrl: targetUrl, docName: inputVal });
        overlay.remove();
    };
  },

  updateState: (state, text) => {
    const btn = document.querySelector('#sdl-overlay .sdl-scanning') || document.getElementById('sdl-hq-native-btn');
    if (!btn) return;
    const titleEl = btn.querySelector('.sdl-btn-title');
    if (titleEl) titleEl.innerText = text;
  },

  updateProgress: (pct, text) => {
    const fill = document.getElementById('sdl-progress-fill');
    if (fill) fill.style.width = pct + '%';
  }
};

const observer = new MutationObserver(() => {
    if (Utils.isScribdHost() && !Utils.isEmbedView()) hijackDownloadButton();
});
window.addEventListener('load', () => {
    if (Utils.isScribdHost()) {
        if (Utils.isEmbedView()) Interface.render();
        else hijackDownloadButton();
    }
    observer.observe(document.body, { childList: true, subtree: true });
});
