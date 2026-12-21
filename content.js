/**
 * Scribd Download
 * %100 Original Professional Logic - Direct Download Update
 * Developed by Tarık Eler (https://github.com/TARIKTR1099)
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
  sanitize: (name) => {
    return name.replace(/[\r\n]+/g, ' ')
      .replace(/[^a-zA-Z0-9\s\-_\u00C0-\u00FF]/g, '')
      .trim()
      .replace(/\s+/g, '_');
  }
};

const Interface = {
  execute: () => {
    const docId = Utils.getDocumentId();
    if (!docId) return;

    const docName = Utils.getCleanFilename();
    const slug = Utils.sanitize(docName).replace(/_/g, '-').toLowerCase();
    const targetUrl = `https://www.scribd.com/document/${docId}/${slug}`;
    
    // Directly trigger external downloader
    chrome.runtime.sendMessage({ 
        action: "open_external_downloader", 
        docUrl: targetUrl, 
        docName: docName + ".pdf" 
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
  const btn = document.createElement('div');
  btn.textContent = label('direct_btn');
  btn.style.cssText = `display:inline-flex;align-items:center;justify-content:center;background:linear-gradient(135deg,#2563eb,#1d4ed8);color:#fff;padding:0 20px;height:40px;border-radius:8px;font-size:14px;font-weight:700;cursor:pointer;font-family:system-ui,-apple-system,sans-serif;box-shadow:0 4px 10px rgba(37,99,235,.4);transition:all .2s;user-select:none;`;
  btn.onmouseenter = () => { btn.style.filter = "brightness(1.1)"; btn.style.transform = "translateY(-1px)"; };
  btn.onmouseleave = () => { btn.style.filter = "brightness(1)"; btn.style.transform = "translateY(0)"; };
  btn.onclick = (e) => { e.preventDefault(); e.stopPropagation(); Interface.execute(); };
  shadow.appendChild(btn);
  return host;
}

function applyPaidVisibility(showPaid) {
  document.querySelectorAll('[data-e2e="multi-format-download-button"]').forEach((btn) => {
    btn.dataset.modified = "true";
    const textSpan = btn.querySelector('span:not(.Icon-module_wrapper_LUeQrI)');
    if (textSpan) textSpan.innerText = label('paid_btn');
    // Paid button hidden by default; popup setting can reveal it.
    btn.style.display = showPaid ? '' : 'none';
  });
  // ponytail: showing paid also restores any ancestor wrapper that was collapsed.
  document.querySelectorAll('.DropdownMenu-module_wrapper_-3wi4F').forEach((w) => {
    const paid = w.querySelector('[data-e2e="multi-format-download-button"]');
    if (paid && paid.style.display !== 'none') w.style.display = '';
  });
}

function hijackDownloadButton() {
  const originalBtn = document.querySelector('[data-e2e="multi-format-download-button"]');
  applyPaidVisibility(AppState.showPaid);

  if (document.getElementById('sdl-shadow-host')) return;
  const ourBtn = makeOurButton();

  if (originalBtn && originalBtn.parentNode) {
    ourBtn.style.marginLeft = "12px";
    const wrapper = originalBtn.closest('.DropdownMenu-module_wrapper_-3wi4F') || originalBtn;
    (wrapper.parentNode || originalBtn.parentNode).insertBefore(ourBtn, wrapper.nextSibling || null);
  } else {
    // Fallback: no Scribd button found -> fixed floating button, always reachable.
    ourBtn.id = 'sdl-shadow-host-float';
    ourBtn.style.cssText = "position:fixed;right:20px;bottom:24px;z-index:2147483647;";
    const fl = ourBtn.shadowRoot.querySelector('div');
    fl.style.cssText += ";box-shadow:0 8px 24px rgba(0,0,0,.45);height:46px;padding:0 24px;";
    (document.body || document.documentElement).appendChild(ourBtn);
  }
}

// Read the paid-button preference and keep it in sync with popup changes.
try {
  chrome.storage.local.get(['showPaid'], (r) => { AppState.showPaid = !!r.showPaid; hijackDownloadButton(); });
  if (chrome.storage.onChanged) {
    chrome.storage.onChanged.addListener((changes) => {
      if (changes.showPaid) { AppState.showPaid = !!changes.showPaid.newValue; applyPaidVisibility(AppState.showPaid); }
    });
  }
} catch (e) { AppState.showPaid = false; }

const observer = new MutationObserver(() => {
  if (Utils.isScribdHost() && !Utils.isEmbedView()) hijackDownloadButton();
});

window.addEventListener('load', () => {
  if (Utils.isScribdHost() && !Utils.isEmbedView()) {
    hijackDownloadButton();
    observer.observe(document.body, { childList: true, subtree: true });
  }
});

// pair-extraordinaire collaboration marker
