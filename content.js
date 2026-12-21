/**
 * Scribd Download
 * %100 Original Professional Logic - Direct Download Update
 * Developed by Tarık Eler (https://github.com/TARIKTR1099)
 */

const AppState = {
  currentDocId: null,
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

function hijackDownloadButton() {
  const originalBtn = document.querySelector('[data-e2e="multi-format-download-button"]');
  if (!originalBtn || originalBtn.dataset.modified) return;
  originalBtn.dataset.modified = "true";

  // Label the original paid button in the detected device language
  const lang = AppState.language;
  const label = (key) => (typeof I18n !== 'undefined' && I18n.t)
    ? I18n.t(lang, 'overlay', key)
    : (lang === 'tr' ? (key === 'paid_btn' ? 'Paralı İndir' : 'Direkt İndir') : (key === 'paid_btn' ? 'Paid Download' : 'Direct Download'));

  const textSpan = originalBtn.querySelector('span:not(.Icon-module_wrapper_LUeQrI)');
  if (textSpan) textSpan.innerText = label('paid_btn');

  // Add our custom direct download button
  const shadowHost = document.createElement('div');
  shadowHost.id = "sdl-shadow-host";
  shadowHost.style.cssText = "display:inline-block; vertical-align:middle; margin-left:12px;";
  const shadow = shadowHost.attachShadow({mode: 'closed'});
  const ourBtn = document.createElement('div');
  ourBtn.innerText = label('direct_btn');
  ourBtn.style.cssText = `display: inline-flex; align-items: center; justify-content: center; background: linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%); color: white; padding: 0 20px; height: 40px; border-radius: 8px; font-size: 14px; font-weight: 700; cursor: pointer; font-family: system-ui, -apple-system, sans-serif; box-shadow: 0 4px 10px rgba(37, 99, 235, 0.4); transition: all 0.2s; user-select: none;`;
  
  ourBtn.onmouseenter = () => { ourBtn.style.filter = "brightness(1.1)"; ourBtn.style.transform = "translateY(-1px)"; };
  ourBtn.onmouseleave = () => { ourBtn.style.filter = "brightness(1)"; ourBtn.style.transform = "translateY(0)"; };
  ourBtn.onclick = (e) => { 
    e.preventDefault(); 
    e.stopPropagation(); 
    Interface.execute(); 
  };
  
  shadow.appendChild(ourBtn);
  const wrapper = originalBtn.closest('.DropdownMenu-module_wrapper_-3wi4F') || originalBtn;
  if (wrapper.parentNode) {
    wrapper.parentNode.insertBefore(shadowHost, wrapper.nextSibling);
  }
}

const observer = new MutationObserver(() => {
    if (Utils.isScribdHost() && !Utils.isEmbedView()) hijackDownloadButton();
});

window.addEventListener('load', () => {
    if (Utils.isScribdHost() && !Utils.isEmbedView()) hijackDownloadButton();
    observer.observe(document.body, { childList: true, subtree: true });
});

// pair-extraordinaire collaboration marker
