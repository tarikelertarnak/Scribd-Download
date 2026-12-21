/**
 * Scribd Download - content script
 * Developed by Tarık Eler (https://github.com/tarikelertarnak)
 *
 * ponytail: v1.0 davranışına dönüldü — observer sadece buton yoksa çalışır,
 * tek querySelector kullanır, mutation storm'unda DOM taraması yapmaz.
 */

const AppState = {
  currentDocId: null,
  showPaid: false,
  language: (typeof I18n !== 'undefined' && I18n.resolve)
    ? I18n.resolve(navigator.languages || [navigator.language])
    : 'en'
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
  getCleanFilename: () => {
    try {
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
      if (!foundName || foundName === "Scribd") foundName = "Scribd_Document_" + Date.now();
      return Utils.sanitize(foundName);
    } catch (e) { return "Scribd_Document_" + Date.now(); }
  },
  sanitize: (name) => name.replace(/[\r\n]+/g, ' ')
    .replace(/[^a-zA-Z0-9\s\-_\u00C0-\u00FF]/g, '')
    .trim().replace(/\s+/g, '_')
};

const Interface = {
  execute: () => {
    const docId = Utils.getDocumentId();
    if (!docId) return;
    const docName = Utils.getCleanFilename();
    const slug = Utils.sanitize(docName).replace(/_/g, '-').toLowerCase();
    const targetUrl = `https://www.scribd.com/document/${docId}/${slug}`;
    chrome.runtime.sendMessage({
      action: "open_external_downloader", docUrl: targetUrl, docName: docName + ".pdf"
    });
  }
};

const label = (key) => {
  const lang = AppState.language;
  return (typeof I18n !== 'undefined' && I18n.t)
    ? I18n.t(lang, 'overlay', key)
    : (lang === 'tr' ? (key === 'paid_btn' ? 'Paralı İndir' : 'İndir') : (key === 'paid_btn' ? 'Paid Download' : 'Download'));
};

function makeOurButton() {
  const host = document.createElement('div');
  host.id = "sdl-shadow-host";
  host.style.cssText = "display:inline-block; vertical-align:middle;";
  const shadow = host.attachShadow({ mode: 'closed' });
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.setAttribute('aria-label', label('direct_btn'));
  btn.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-3px;margin-right:6px"><path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M4 20h16"/></svg>' + label('direct_btn');
  // Boss: exact brand green #098647
  btn.style.cssText = `display:inline-flex;align-items:center;justify-content:center;background:#098647;color:#fff;border:none;padding:0 20px;height:40px;border-radius:8px;font-size:14px;font-weight:700;cursor:pointer;font-family:system-ui,-apple-system,sans-serif;box-shadow:0 4px 10px rgba(9,134,71,.35);transition:filter .2s;user-select:none;`;
  btn.onmouseenter = () => { btn.style.filter = "brightness(1.12)"; };
  btn.onmouseleave = () => { btn.style.filter = "brightness(1)"; };
  btn.onclick = (e) => { e.preventDefault(); e.stopPropagation(); Interface.execute(); };
  shadow.appendChild(btn);
  return host;
}

function applyPaidVisibility() {
  // ponytail: tek querySelector, cache'lenir. querySelectorAll YOK — mutation storm'da CPU yakardı.
  const btn = document.querySelector('[data-e2e="multi-format-download-button"]');
  if (!btn) return;
  if (btn.dataset.modified) return;   // v1.0 erken-dönüş: bir kez işaretle, tekrar tarama yok
  btn.dataset.modified = "true";
  const textSpan = btn.querySelector('span:not(.Icon-module_wrapper_LUeQrI)');
  if (textSpan) textSpan.innerText = label('paid_btn');
  btn.style.display = AppState.showPaid ? '' : 'none';
}

function hijackDownloadButton() {
  if (!Utils.isScribdHost() || Utils.isEmbedView()) return;
  if (document.getElementById('sdl-shadow-host')) return; // bir kez ekle, tekrar yok

  applyPaidVisibility();
  const ourBtn = makeOurButton();
  const originalBtn = document.querySelector('[data-e2e="multi-format-download-button"]');
  if (originalBtn && originalBtn.parentNode) {
    ourBtn.style.marginLeft = "12px";
    const wrapper = originalBtn.closest('.DropdownMenu-module_wrapper_-3wi4F') || originalBtn;
    (wrapper.parentNode || originalBtn.parentNode).insertBefore(ourBtn, wrapper.nextSibling || null);
  } else {
    ourBtn.style.cssText = "position:fixed;right:20px;bottom:24px;z-index:2147483647;";
    (document.body || document.documentElement).appendChild(ourBtn);
  }
}

// Ayar sadece bir kez okunur; değişirse sadece ilgili butonun görünürlüğü güncellenir.
try {
  chrome.storage.local.get(['showPaid'], (r) => {
    AppState.showPaid = !!r.showPaid;
    const p = document.querySelector('[data-e2e="multi-format-download-button"]');
    if (p) p.style.display = AppState.showPaid ? '' : 'none';
    hijackDownloadButton();
  });
  if (chrome.storage.onChanged) {
    chrome.storage.onChanged.addListener((changes) => {
      if (changes.showPaid) {
        AppState.showPaid = !!changes.showPaid.newValue;
        const p = document.querySelector('[data-e2e="multi-format-download-button"]'); // tek sorgu
        if (p) p.style.display = AppState.showPaid ? '' : 'none';
      }
    });
  }
} catch (e) { AppState.showPaid = false; }

// ponytail: throttle — mutation storm'unda en fazla 1 saniyede bir dene.
let scheduled = false;
const observer = new MutationObserver(() => {
  if (scheduled || document.getElementById('sdl-shadow-host')) return;
  scheduled = true;
  setTimeout(() => { scheduled = false; hijackDownloadButton(); }, 1000);
});

window.addEventListener('load', () => {
  if (!Utils.isScribdHost() || Utils.isEmbedView()) return;
  hijackDownloadButton();
  observer.observe(document.body, { childList: true, subtree: true });
});
