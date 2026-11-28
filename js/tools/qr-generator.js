// QR Code Generator Tool Logic (100% Client-Side)

let cachedQrLib = null;

/**
 * Escapes special characters in Wi-Fi QR fields per ZXing spec.
 * @param {string} value
 * @returns {string}
 */
export function escapeWifiField(value = '') {
  return String(value).replace(/([\\;,:"])/g, '\\$1');
}

/**
 * Builds a standard Wi-Fi QR payload string.
 * @param {{ ssid?: string, password?: string, security?: string, hidden?: boolean }} config
 * @returns {string}
 */
export function buildWifiPayload({
  ssid = '',
  password = '',
  security = 'WPA',
  hidden = false,
} = {}) {
  const cleanSsid = String(ssid).trim();
  if (!cleanSsid) return '';
  const enc = ['WPA', 'WEP', 'nopass'].includes(security) ? security : 'WPA';
  const passPart = enc === 'nopass' ? '' : `P:${escapeWifiField(password)};`;
  const hiddenPart = hidden ? 'H:true;' : '';
  return `WIFI:T:${enc};S:${escapeWifiField(cleanSsid)};${passPart}${hiddenPart};`;
}

/**
 * Formats a clean download filename for a generated QR code.
 * @param {'text'|'wifi'} mode
 * @param {string} label
 * @param {'png'|'svg'} ext
 * @returns {string}
 */
export function formatQrFilename(mode = 'text', label = '', ext = 'png') {
  const raw = String(label || '')
    .replace(/^https?:\/\//i, '')
    .replace(/[^a-z0-9-_]+/gi, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32)
    .toLowerCase();
  const base = raw || (mode === 'wifi' ? 'wifi' : 'code');
  return `qr-${base}.${ext}`;
}

async function loadQrLib() {
  if (cachedQrLib) return cachedQrLib;
  // ponytail: lazy-load battle-tested QR encoder from CDN instead of hand-rolling Reed-Solomon
  const mod = await import('https://cdn.jsdelivr.net/npm/qrcode@1.5.4/+esm');
  cachedQrLib = mod.default || mod;
  return cachedQrLib;
}

export default {
  render(container) {
    container.innerHTML = `
      <div class="qr-tool-layout">
        <!-- Controls Column -->
        <div class="card-premium qr-controls-card">
          <div class="qr-mode-tabs" role="tablist" aria-label="QR Code Type">
            <button type="button" class="qr-tab-btn active" data-mode="text" role="tab" aria-selected="true">URL / Text</button>
            <button type="button" class="qr-tab-btn" data-mode="wifi" role="tab" aria-selected="false">Wi-Fi Network</button>
          </div>

          <!-- URL / Text Panel -->
          <div id="qrTextPanel" class="qr-mode-panel">
            <div class="form-group">
              <label for="qrTextInput">Content (URL, text, email, phone)</label>
              <textarea id="qrTextInput" class="input-premium qr-textarea" rows="4" placeholder="https://tt.crda.dev">https://tt.crda.dev</textarea>
            </div>
          </div>

          <!-- Wi-Fi Panel -->
          <div id="qrWifiPanel" class="qr-mode-panel" style="display: none;">
            <div class="form-group">
              <label for="qrWifiSsid">Network Name (SSID)</label>
              <input type="text" id="qrWifiSsid" class="input-premium" placeholder="MyWiFiNetwork" autocomplete="off">
            </div>
            <div class="form-group">
              <label for="qrWifiPass">Password</label>
              <input type="text" id="qrWifiPass" class="input-premium" placeholder="Enter Wi-Fi password" autocomplete="off">
            </div>
            <div class="qr-wifi-row">
              <div class="form-group" style="margin-bottom: 0; flex: 1;">
                <label for="qrWifiSecurity">Encryption</label>
                <select id="qrWifiSecurity" class="input-premium">
                  <option value="WPA" selected>WPA / WPA2 / WPA3</option>
                  <option value="WEP">WEP</option>
                  <option value="nopass">None (Open)</option>
                </select>
              </div>
              <label class="qr-checkbox-label" for="qrWifiHidden">
                <input type="checkbox" id="qrWifiHidden">
                <span>Hidden SSID</span>
              </label>
            </div>
          </div>

          <!-- Styling & Output Options -->
          <div class="qr-options-grid">
            <div class="form-group" style="margin-bottom: 0;">
              <label for="qrSizeSelect">Export Size</label>
              <select id="qrSizeSelect" class="input-premium">
                <option value="256">256 × 256 px</option>
                <option value="512" selected>512 × 512 px</option>
                <option value="1024">1024 × 1024 px</option>
              </select>
            </div>

            <div class="form-group" style="margin-bottom: 0;">
              <label for="qrEccSelect">Error Correction</label>
              <select id="qrEccSelect" class="input-premium">
                <option value="L">Low (7%)</option>
                <option value="M" selected>Medium (15%)</option>
                <option value="Q">Quartile (25%)</option>
                <option value="H">High (30%)</option>
              </select>
            </div>

            <div class="form-group" style="margin-bottom: 0;">
              <label for="qrFgColor">Foreground</label>
              <div class="qr-color-field">
                <input type="color" id="qrFgColor" value="#000000" aria-label="Foreground color">
                <span id="qrFgHex" class="qr-color-hex">#000000</span>
              </div>
            </div>

            <div class="form-group" style="margin-bottom: 0;">
              <label for="qrBgColor">Background</label>
              <div class="qr-color-field">
                <input type="color" id="qrBgColor" value="#ffffff" aria-label="Background color">
                <span id="qrBgHex" class="qr-color-hex">#ffffff</span>
              </div>
            </div>
          </div>
        </div>

        <!-- Preview & Export Column -->
        <div class="card-premium qr-preview-card">
          <div class="qr-preview-stage" id="qrPreviewStage">
            <canvas id="qrCanvas" aria-label="Generated QR Code"></canvas>
            <p id="qrEmptyState" class="qr-empty-state" style="display: none;">Enter content to generate a QR code.</p>
          </div>

          <div class="qr-meta-bar">
            <span id="qrCharCount">19 chars</span>
            <span id="qrStatusMsg">100% local · never expires</span>
          </div>

          <div class="qr-actions">
            <button type="button" id="qrDownloadPngBtn" class="btn-primary">
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>
              <span>Download PNG</span>
            </button>
            <button type="button" id="qrDownloadSvgBtn" class="btn-secondary">
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>
              <span>Download SVG</span>
            </button>
            <button type="button" id="qrCopyPngBtn" class="btn-secondary">
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>
              <span id="qrCopyBtnText">Copy PNG</span>
            </button>
          </div>
        </div>
      </div>
    `;

    this.initEvents(container);
  },

  initEvents(container) {
    const tabBtns = container.querySelectorAll('.qr-tab-btn');
    const textPanel = container.querySelector('#qrTextPanel');
    const wifiPanel = container.querySelector('#qrWifiPanel');

    const textInput = container.querySelector('#qrTextInput');
    const wifiSsid = container.querySelector('#qrWifiSsid');
    const wifiPass = container.querySelector('#qrWifiPass');
    const wifiSecurity = container.querySelector('#qrWifiSecurity');
    const wifiHidden = container.querySelector('#qrWifiHidden');

    const sizeSelect = container.querySelector('#qrSizeSelect');
    const eccSelect = container.querySelector('#qrEccSelect');
    const fgColor = container.querySelector('#qrFgColor');
    const bgColor = container.querySelector('#qrBgColor');
    const fgHex = container.querySelector('#qrFgHex');
    const bgHex = container.querySelector('#qrBgHex');

    const canvas = container.querySelector('#qrCanvas');
    const emptyState = container.querySelector('#qrEmptyState');
    const charCount = container.querySelector('#qrCharCount');
    const statusMsg = container.querySelector('#qrStatusMsg');

    const downloadPngBtn = container.querySelector('#qrDownloadPngBtn');
    const downloadSvgBtn = container.querySelector('#qrDownloadSvgBtn');
    const copyPngBtn = container.querySelector('#qrCopyPngBtn');
    const copyBtnText = container.querySelector('#qrCopyBtnText');

    let activeMode = 'text';
    let renderToken = 0;

    function getPayload() {
      if (activeMode === 'wifi') {
        return buildWifiPayload({
          ssid: wifiSsid.value,
          password: wifiPass.value,
          security: wifiSecurity.value,
          hidden: wifiHidden.checked,
        });
      }
      return textInput.value.trim();
    }

    function getQrOptions() {
      return {
        width: Number(sizeSelect.value) || 512,
        margin: 2,
        errorCorrectionLevel: eccSelect.value || 'M',
        color: {
          dark: fgColor.value,
          light: bgColor.value,
        },
      };
    }

    function setButtonsDisabled(disabled) {
      downloadPngBtn.disabled = disabled;
      downloadSvgBtn.disabled = disabled;
      copyPngBtn.disabled = disabled;
    }

    async function updateQr() {
      const payload = getPayload();
      const token = ++renderToken;
      charCount.textContent = `${payload.length} ${payload.length === 1 ? 'char' : 'chars'}`;

      if (!payload) {
        canvas.style.display = 'none';
        emptyState.style.display = 'block';
        setButtonsDisabled(true);
        return;
      }

      try {
        const QRCode = await loadQrLib();
        if (token !== renderToken) return;

        await QRCode.toCanvas(canvas, payload, getQrOptions());
        if (token !== renderToken) return;

        canvas.style.display = 'block';
        emptyState.style.display = 'none';
        statusMsg.textContent = '100% local · never expires';
        statusMsg.style.color = '';
        setButtonsDisabled(false);
      } catch (err) {
        if (token !== renderToken) return;
        console.error('QR generation failed:', err);
        canvas.style.display = 'none';
        emptyState.style.display = 'block';
        emptyState.textContent = 'Unable to generate QR code. Input may be too long.';
        statusMsg.textContent = 'Generation error';
        statusMsg.style.color = 'var(--danger)';
        setButtonsDisabled(true);
      }
    }

    tabBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        activeMode = btn.getAttribute('data-mode');
        tabBtns.forEach((b) => {
          const isActive = b === btn;
          b.classList.toggle('active', isActive);
          b.setAttribute('aria-selected', String(isActive));
        });
        textPanel.style.display = activeMode === 'text' ? 'block' : 'none';
        wifiPanel.style.display = activeMode === 'wifi' ? 'block' : 'none';
        emptyState.textContent = 'Enter content to generate a QR code.';
        updateQr();
      });
    });

    wifiSecurity.addEventListener('change', () => {
      const isOpen = wifiSecurity.value === 'nopass';
      wifiPass.disabled = isOpen;
      if (isOpen) wifiPass.value = '';
      updateQr();
    });

    fgColor.addEventListener('input', () => {
      fgHex.textContent = fgColor.value;
      updateQr();
    });

    bgColor.addEventListener('input', () => {
      bgHex.textContent = bgColor.value;
      updateQr();
    });

    [textInput, wifiSsid, wifiPass, wifiHidden, sizeSelect, eccSelect].forEach(
      (el) => {
        el.addEventListener('input', updateQr);
        el.addEventListener('change', updateQr);
      }
    );

    downloadPngBtn.addEventListener('click', () => {
      const payload = getPayload();
      if (!payload) return;
      const label = activeMode === 'wifi' ? wifiSsid.value : payload;
      const link = document.createElement('a');
      link.download = formatQrFilename(activeMode, label, 'png');
      link.href = canvas.toDataURL('image/png');
      link.click();
    });

    downloadSvgBtn.addEventListener('click', async () => {
      const payload = getPayload();
      if (!payload) return;
      try {
        const QRCode = await loadQrLib();
        const svgStr = await QRCode.toString(payload, {
          ...getQrOptions(),
          type: 'svg',
        });
        const blob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const label = activeMode === 'wifi' ? wifiSsid.value : payload;
        const link = document.createElement('a');
        link.download = formatQrFilename(activeMode, label, 'svg');
        link.href = url;
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      } catch (err) {
        console.error('SVG export failed:', err);
      }
    });

    copyPngBtn.addEventListener('click', () => {
      if (!navigator.clipboard || typeof ClipboardItem === 'undefined') {
        copyBtnText.textContent = 'Not supported';
        setTimeout(() => {
          copyBtnText.textContent = 'Copy PNG';
        }, 1800);
        return;
      }
      canvas.toBlob(async (blob) => {
        if (!blob) return;
        try {
          await navigator.clipboard.write([
            new ClipboardItem({ 'image/png': blob }),
          ]);
          copyBtnText.textContent = 'Copied!';
          setTimeout(() => {
            copyBtnText.textContent = 'Copy PNG';
          }, 1800);
        } catch (err) {
          console.error('Clipboard copy failed:', err);
          copyBtnText.textContent = 'Copy failed';
          setTimeout(() => {
            copyBtnText.textContent = 'Copy PNG';
          }, 1800);
        }
      }, 'image/png');
    });

    updateQr();
  },
};
