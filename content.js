/**
 * Scribd Download - content script
 * Developed by Tarık Eler (https://github.com/tarikelertarnak)
 *
 * ponytail: v1.0 davranışı + v2 site entegrasyonu.
 * - Observer sadece buton yoksa çalışır, tek querySelector, mutation storm'unda tarama yok.
 * - Scribd'in site ikonu (download-arrow-into-tray) birebir kopyalanır.
 * - Sayfadaki TÜM "download" alanları bizim butonla değiştirilir, gruplu combobox kaldırılır.
 * - Nav'daki "Download free for 30 days" butonu kaldırılır.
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
  sanitize: (name) => name.replace(/[\r\n]+/g, ' ')
    .replace(/[^a-zA-Z0-9\s\-_\u00C0-\u00FF]/g, '')
    .trim().replace(/\s+/g, '_')
};

const Interface = {
  execute: (btn) => {
    const href = window.location.href;
    const docId = Utils.getDocumentId();
    if (!docId) return;
    // ponytail v3.1.0: Scribd sayfasındaki buton ayarlardaki motoru kullanır;
    // tıklama anında görünür ilerleme gösterir.
    const labelEl = btn && btn.querySelector('.sdl-our-label');
    const original = labelEl ? labelEl.textContent : null;
    if (btn) {
      btn.disabled = true;
      btn.style.cursor = 'wait';
      btn.style.opacity = '.82';
      if (labelEl) labelEl.textContent = label('preparing');
    }
    watchProgress(btn, labelEl, original);
    chrome.storage.local.get(['engine', 'pipelineEnabled'], (r) => {
      if (r.pipelineEnabled === false) {
        restoreButton(btn, labelEl, original, label('disabled'));
        return;
      }
      chrome.runtime.sendMessage({
        action: 'download_engine', engine: r.engine || 'default', docUrl: href, docName: Utils.getCleanFilename() + '.pdf'
      }, (res) => {
        if (!btn || !timerId) return;
        if (res && res.success === false) {
          restoreButton(btn, labelEl, original, label('failed'));
          return;
        }
        if ((r.engine || 'default') === 'legacy') {
          restoreButton(btn, labelEl, original);
          return;
        }
        if (labelEl) labelEl.textContent = label('working');
      });
    });
  }
};

function restoreButton(btn, labelEl, original, text) {
  clearInterval(timerId); timerId = null;
  if (!btn) return;
  btn.disabled = false;
  btn.style.cursor = 'pointer';
  btn.style.opacity = '';
  const finalText = text || original || label('direct_btn');
  if (labelEl) labelEl.textContent = finalText;
  // Durum yazısı (başladı/başarısız) kısa süre görünür, sonra buton eski hâline döner.
  if (text && labelEl) {
    setTimeout(() => {
      if (labelEl.textContent === finalText) labelEl.textContent = original || label('direct_btn');
    }, 3500);
  }
}

// ponytail v3.1.0: offscreen Script PDF motorunun canlı ilerlemesini buton üstünde göster.
// complete/failed kesin gelir; 10 dk üst sınır yalnızca service worker ölürse devreye girer.
let timerId = null;
function watchProgress(btn, labelEl, original) {
  clearInterval(timerId);
  let ticks = 0;
  timerId = setInterval(() => {
    ticks++;
    if (!chrome.runtime || !chrome.runtime.sendMessage) return;
    chrome.runtime.sendMessage({ action: 'engine_status' }, (res) => {
      const st = res && res.state;
      if (!st) return;
      const done = st.running === false && (st.phase === 'complete' || st.phase === 'failed');
      const active = st.running || ['preparing', 'rendering', 'assembling', 'saving'].includes(st.phase);
      if (active && labelEl) {
        const pct = st.total > 0 && st.phase === 'rendering'
          ? Math.round(st.completed / st.total * 100) : null;
        labelEl.textContent = pct != null
          ? label('rendering') + ' ' + pct + '%'
          : label(st.phase === 'saving' ? 'downloading' : (st.phase === 'assembling' ? 'assembling' : 'working'));
      }
      if (done || ticks > 1200) {
        restoreButton(btn, labelEl, original, st.phase === 'failed'
          ? label('failed') : (st.phase === 'complete' ? label('done') : (original || label('direct_btn'))));
      }
    });
  }, 500);
}

const label = (key) => {
  const lang = AppState.language;
  return (typeof I18n !== 'undefined' && I18n.t)
    ? I18n.t(lang, 'overlay', key)
    : (lang === 'tr' ? 'İndir' : 'Download');
};

// Scribd'in kendi indirme ikonu (site ile birebir: download-arrow-into-tray, 16x16 currentColor).
const SCRIBD_ICON = '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-hidden="true" focusable="false" style="vertical-align:-3px;margin-right:6px"><path fill-rule="evenodd" clip-rule="evenodd" d="M7 7.586V1h2v6.586l2.293-2.293 1.414 1.414-4 4-.707.707-.707-.707-4-4 1.414-1.414L7 7.586ZM0 12v-2h2v2a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1v-2h2v2a3 3 0 0 1-3 3H3a3 3 0 0 1-3-3Z" fill="currentColor"></path></svg>';

function makeOurButton() {
  const host = document.createElement('div');
  host.id = "sdl-shadow-host";
  host.style.cssText = "display:inline-block; vertical-align:middle;";
  const shadow = host.attachShadow({ mode: 'open' });
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'sdl-our-btn';
  btn.setAttribute('aria-label', label('direct_btn'));
  btn.innerHTML = SCRIBD_ICON + '<span class="sdl-our-label">' + label('direct_btn') + '</span>';
  // Boss: exact brand green #098647 + site ikonu.
  btn.style.cssText = `display:inline-flex;align-items:center;justify-content:center;background:#098647;color:#fff;border:none;padding:0 20px;height:40px;border-radius:8px;font-size:14px;font-weight:700;cursor:pointer;font-family:system-ui,-apple-system,sans-serif;box-shadow:0 4px 10px rgba(9,134,71,.35);transition:filter .2s;user-select:none;`;
  btn.onmouseenter = () => { btn.style.filter = "brightness(1.12)"; };
  btn.onmouseleave = () => { btn.style.filter = "brightness(1)"; };
  btn.onclick = (e) => { e.preventDefault(); e.stopPropagation(); Interface.execute(btn); };
  shadow.appendChild(btn);
  return host;
}

// Nav'daki "Download free for 30 days" butonunu kaldır (span/li kalıntısı da temizlenir).
function removeNavTrial() {
  const trial = document.querySelector('[data-e2e="megamenu-top-bar-read-free-button"]');
  if (!trial) return;
  const host = trial.closest('li') || trial.parentElement || trial;
  host.remove();
}

// Scribd'in gruplu split-dropdown butonunu (+ yanındaki combobox/arrow) tamamen kaldır.
function removeSplitDropdown() {
  const btn = document.querySelector('[data-e2e="multi-format-download-button"]');
  if (!btn) return;
  const wrapper = btn.closest('.DropdownMenu-module_wrapper_-3wi4F') || btn.parentElement || btn;
  wrapper.remove();
}

// SayfadakiHER "download" alanını bizim yeşil butonla değiştir.
// Kazanılan düğümler: SplitDropdown, "Download to read ad-free" linkleri, nav trial.
// 163 adet ad-free link varsa hepsini tek tek değiştirmek DOM'u şişirmez — hepsi aynı
// davranışa bağlanır, sadece görünür olanlar işaretlenir (ponytail: tek seferlik scan).
function replaceAllDownloadSurfaces() {
  if (document.getElementById('sdl-replaced')) return;
  const marker = document.createElement('div');
  marker.id = 'sdl-replaced';
  marker.style.cssText = 'display:none';
  (document.body || document.documentElement).appendChild(marker);

  removeNavTrial();

  // Ponytail: querySelectorAll tek seferlik, gerçek DOM taraması sadece yüklemede.
  // Sonrasında observer sadece yeni buton arar, burayı tekrar taramaz.
  const links = document.querySelectorAll('a[href*="behavior_tag=download"], a[href*="oauth/signup"][href*="doc_id"]');
  const nodeList = Array.from(links);
  for (const el of nodeList) {
    const txt = (el.innerText || '').trim().toLowerCase();
    if (!txt.includes('download') && !txt.includes('indir')) continue;
    // Ponytail: bu 163 link gizli modal arka planında; her birine buton eklemek
    // sayfayı yeşil butonlarla doldurur. Hepsini gizle — tek butonumuz yeterli.
    el.style.display = 'none';
  }
}

function hijackDownloadButton() {
  if (!Utils.isScribdHost() || Utils.isEmbedView()) return;
  if (document.getElementById('sdl-shadow-host')) return; // bir kez ekle, tekrar yok

  // Önce ana split-dropdown'ın yerine kendi butonumuzu koy, SONRA kaldır.
  const originalBtn = document.querySelector('[data-e2e="multi-format-download-button"]');
  const ourBtn = makeOurButton();
  if (originalBtn && originalBtn.parentNode) {
    ourBtn.style.marginLeft = "12px";
    const wrapper = originalBtn.closest('.DropdownMenu-module_wrapper_-3wi4F') || originalBtn;
    (wrapper.parentNode || originalBtn.parentNode).insertBefore(ourBtn, wrapper);
    wrapper.remove(); // gruplu combobox/arrow gitti
  } else {
    ourBtn.style.cssText = "position:fixed;right:20px;bottom:24px;z-index:2147483647;";
    (document.body || document.documentElement).appendChild(ourBtn);
  }
  // Diğer tüm download yüzeyleri + nav trial.
  replaceAllDownloadSurfaces();
}

// Ayar sadece bir kez okunur. ponytail: paralı indirme seçeneği kaldırıldı, dil kalıyor.
try {
  chrome.storage.local.get(['language'], (r) => {
    if (r.language && r.language !== 'auto' && typeof I18n !== 'undefined' && I18n.supported.includes(r.language)) {
      AppState.language = r.language;
    }
    hijackDownloadButton();
  });
} catch (e) {}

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
