const downloadLang = Object.hasOwn(window.SHOSAI_DOWNLOAD, new URLSearchParams(location.search).get("lang")) ? new URLSearchParams(location.search).get("lang") : "ja";
const downloadText = window.SHOSAI_DOWNLOAD[downloadLang];
document.documentElement.lang = downloadLang;
const translateDownload = (root) => root.querySelectorAll("[data-download-text]").forEach((element) => { element.textContent = downloadText[element.dataset.downloadText]; });
translateDownload(document);
translateDownload(document.getElementById("download-gate-template").content);
document.querySelector(".download-foot a").href = "../stage.html?lang=" + encodeURIComponent(downloadLang);
const downloadCopy = (window.SHOSAI_DOWNLOAD_COPY && (window.SHOSAI_DOWNLOAD_COPY[downloadLang] || window.SHOSAI_DOWNLOAD_COPY.ja)) || {};
document.querySelectorAll('[data-download-copy]').forEach((el) => { if (downloadCopy[el.dataset.downloadCopy]) el.textContent = downloadCopy[el.dataset.downloadCopy]; });
(() => {
  const KEY = 'gamma:download-gate-v1', DAYS = 30;
  const form = document.getElementById('download-gate'), content = document.getElementById('download-gate-content');
  const tpl = document.getElementById('download-gate-template'), input = document.getElementById('download-gate-input'), error = document.getElementById('download-gate-error');
  const toggle = document.getElementById('download-gate-toggle');
  toggle.setAttribute('aria-label', downloadText.showPassphrase);
  toggle.addEventListener('click', () => {
    const visible = input.type === 'password';
    input.type = visible ? 'text' : 'password';
    toggle.setAttribute('aria-pressed', String(visible));
    toggle.setAttribute('aria-label', visible ? downloadText.hidePassphrase : downloadText.showPassphrase);
  });
  const local = ['127.0.0.1', 'localhost', '[::1]'].includes(location.hostname);
  const override = local ? new URLSearchParams(location.search).get('gate-hash') : null;
  const expected = (override && /^[0-9a-f]{64}$/.test(override)) ? override : form.dataset.gateHash;
  const salt = form.dataset.gateSalt, iterations = Number(form.dataset.gateIterations) || 100000;
  const unlock = (submitted = false) => {
    content.replaceChildren(tpl.content.cloneNode(true)); form.hidden = true; content.hidden = false;
    if (submitted) {
      content.querySelector('a.download-action').focus();
      document.getElementById('download-gate-status').textContent = (window.SHOSAI_DOWNLOAD_GATE_COPY[downloadLang] || window.SHOSAI_DOWNLOAD_GATE_COPY.ja).unlocked;
    }
  };
  const remembered = () => { try { const v = JSON.parse(localStorage.getItem(KEY) || 'null'); return v && v.hash === expected && typeof v.until === 'number' && v.until > Date.now(); } catch (_) { return false; } };
  const remember = () => { try { localStorage.setItem(KEY, JSON.stringify({ hash: expected, until: Date.now() + DAYS * 86400000 })); } catch (_) {} };
  async function derive(pass) {
    const enc = new TextEncoder();
    const key = await crypto.subtle.importKey('raw', enc.encode(pass.normalize('NFKC')), 'PBKDF2', false, ['deriveBits']);
    const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(salt), iterations }, key, 256);
    return [...new Uint8Array(bits)].map((b) => b.toString(16).padStart(2, '0')).join('');
  }
  if (remembered()) unlock();
  input.addEventListener('input', () => {
    input.removeAttribute('aria-invalid');
    error.textContent = '';
  });
  form.addEventListener('submit', async (event) => {
    event.preventDefault(); error.textContent = '';
    input.removeAttribute('aria-invalid');
    const pass = input.value.trim();
    if (!pass) {
      error.textContent = downloadText.required;
      input.setAttribute('aria-invalid', 'true');
      input.focus();
      return;
    }
    const button = document.getElementById('download-gate-open'); button.disabled = true;
    try {
      const got = await derive(pass);
      if (got.length === expected.length && got.split('').every((c, i) => c === expected[i])) { remember(); unlock(true); }
      else { error.textContent = downloadText.wrong; input.setAttribute('aria-invalid', 'true'); input.select(); }
    } catch (_) { error.textContent = downloadText.unavailable; }
    button.disabled = false;
  });
})();
if (window.GAMMA_MAC_GUIDANCE?.privateRelease()) window.GAMMA_MAC_GUIDANCE.apply(document, downloadText);
fetch('../native-latest.json', { cache: 'no-store' })
  .then((response) => {
    if (!response.ok) throw new Error('version fetch failed');
    return response.json();
  })
  .then((latest) => {
    const guidance = window.GAMMA_MAC_GUIDANCE;
    if (guidance?.enabled(latest)) guidance.apply(document, downloadText, guidance.anonymousEnabled(latest));
    if (typeof latest.version !== 'string' || !/^\d+(?:\.\d+)*$/.test(latest.version)) return;
    document.getElementById('native-version').textContent = downloadText.version.replace("{version}", latest.version);
  })
  .catch(() => {});
