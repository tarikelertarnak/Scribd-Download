// ponytail v2.5: offscreen belgesi kök dizinde değil, motor alt dizininde.
const OFFSCREEN_URL = "engines/backup/builder.html";
// A new worker has no authoritative state yet. Let the first status request
// restore session progress instead of letting a fresh idle timestamp win.
let state = idleState(0);
let offscreenCreation = null;

chrome.runtime.onInstalled.addListener(() => setState(idleState()));
chrome.runtime.onStartup.addListener(() => setState(idleState()));

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.type === "start-job") {
    startJob(message.job).then(sendResponse, error => sendResponse({ ok: false, error: error.message }));
    return true;
  }

  if (message?.type === "get-status") {
    getBackupStatus().then(sendResponse);
    return true;
  }

  if (message?.type === "progress-update") {
    setState({ ...state, ...message.update, updatedAt: Date.now() });
    sendResponse({ ok: true });
    return;
  }

  if (message?.type === "save-pdf") {
    // ponytail v3.0.0: blob: URL offscreen belgesine aittir; kullanıcı dosya adını onaylar.
    chrome.downloads.download({ url: message.url, filename: message.filename, saveAs: true, conflictAction: "uniquify" }).then(
      id => sendResponse({ ok: true, downloadId: id }),
      error => sendResponse({ ok: false, error: error.message })
    );
    return true;
  }
});

async function startJob(job) {
  await ensureOffscreenDocument();
  const response = await chrome.runtime.sendMessage({ type: "enqueue-job", job });
  if (!response?.ok) {
    await setState({ ...state, running: false, phase: "failed", message: response?.error || "The hidden renderer did not start." });
    return { ok: false, error: state.message };
  }
  return response;
}

// ponytail v2.5: chrome.runtime.sendMessage kendine teslim olmaz;
// aynı worker'da durum doğrudan okunur (popup/engine_status için).
async function getBackupStatus() {
  const result = await chrome.storage.session.get("downloadState").catch(() => ({}));
  const stored = result.downloadState;
  if (stored && Number(stored.updatedAt) > Number(state.updatedAt)) state = stored;
  return { ok: true, state };
}

async function ensureOffscreenDocument() {
  if (!offscreenCreation) {
    offscreenCreation = createOffscreenDocumentIfMissing().finally(() => { offscreenCreation = null; });
  }
  return offscreenCreation;
}

async function createOffscreenDocumentIfMissing() {
  const url = chrome.runtime.getURL(OFFSCREEN_URL);
  if (chrome.runtime.getContexts) {
    const contexts = await chrome.runtime.getContexts({ contextTypes: ["OFFSCREEN_DOCUMENT"], documentUrls: [url] });
    if (contexts.length) return;
  } else if (await chrome.offscreen.hasDocument()) {
    return;
  }
  await chrome.offscreen.createDocument({
    url: OFFSCREEN_URL,
    reasons: ["DOM_PARSER", "BLOBS"],
    justification: "Render Scribd page DOM, assemble page canvases, and create the downloadable PDF blob."
  });
}

async function setState(next) {
  state = next;
  await chrome.storage.session.set({ downloadState: state });
}

function idleState(updatedAt = Date.now()) {
  return {
    running: false,
    phase: "idle",
    message: "Open a Scribd document or preview, then click Download. No scrolling is required.",
    completed: 0,
    total: 0,
    textPages: 0,
    decodedTextPages: 0,
    unresolvedTextPages: 0,
    failures: [],
    queued: [],
    currentDocumentId: null,
    title: "",
    updatedAt
  };
}
