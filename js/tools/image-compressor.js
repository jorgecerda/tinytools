// Image Compressor & Converter Tool Logic (100% Native Browser Canvas API)
import { escapeHtml, formatBytes } from '../shared/utils.js';

const MIME_EXTENSIONS = {
  'image/webp': 'webp',
  'image/jpeg': 'jpg',
  'image/png': 'png',
};

/**
 * Checks whether a File is a supported raster image.
 * @param {File|null} file
 * @returns {boolean}
 */
export function isValidImageFile(file) {
  if (!file || !file.type) return false;
  return file.type.toLowerCase().startsWith('image/') && file.type.toLowerCase() !== 'image/svg+xml';
}

/**
 * Computes aspect-ratio-preserving dimensions constrained by maxWidth.
 * @param {number} width
 * @param {number} height
 * @param {number} maxWidth 0 means keep original size
 * @returns {{ width: number, height: number }}
 */
export function calculateResizedDimensions(width, height, maxWidth = 0) {
  if (!maxWidth || maxWidth <= 0 || width <= maxWidth) {
    return { width, height };
  }
  const ratio = maxWidth / width;
  return {
    width: Math.round(maxWidth),
    height: Math.max(1, Math.round(height * ratio)),
  };
}

/**
 * Calculates percentage size reduction between original and compressed byte counts.
 * Positive values indicate savings; negative values indicate growth.
 * @param {number} originalBytes
 * @param {number} compressedBytes
 * @returns {number}
 */
export function calculateSavings(originalBytes, compressedBytes) {
  if (!originalBytes || originalBytes <= 0) return 0;
  return Math.round(((originalBytes - compressedBytes) / originalBytes) * 100);
}

/**
 * Formats an output filename matching the selected MIME type.
 * @param {string} originalName
 * @param {string} mimeType
 * @returns {string}
 */
export function formatCompressedFilename(
  originalName = 'image',
  mimeType = 'image/webp'
) {
  const dotIdx = originalName.lastIndexOf('.');
  const baseName = dotIdx > 0 ? originalName.substring(0, dotIdx) : originalName;
  const ext = MIME_EXTENSIONS[mimeType] || 'webp';
  return `${baseName}-compressed.${ext}`;
}

function loadImageElement(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error(`Could not decode ${file.name}`));
    };
    img.src = url;
  });
}

async function compressSingleImage(img, { mimeType, quality, maxWidth }) {
  const { width, height } = calculateResizedDimensions(
    img.naturalWidth,
    img.naturalHeight,
    maxWidth
  );
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  // JPEG has no alpha channel; paint white backdrop to avoid black transparent regions
  if (mimeType === 'image/jpeg') {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);
  }
  ctx.drawImage(img, 0, 0, width, height);

  const blob = await new Promise((resolve, reject) => {
    canvas.toBlob(
      (result) => {
        if (result) resolve(result);
        else reject(new Error('Browser failed to encode image.'));
      },
      mimeType,
      mimeType === 'image/png' ? undefined : quality
    );
  });

  return { blob, width, height };
}

export default {
  _objectUrls: [],

  render(container) {
    this._objectUrls = [];

    container.innerHTML = `
      <div class="img-comp-container">
        <!-- Dropzone -->
        <div class="img-comp-dropzone" id="imgCompDropzone">
          <input type="file" id="imgCompFileInput" accept="image/png, image/jpeg, image/webp, image/gif, image/bmp, image/avif" multiple style="display: none;">
          <div class="dropzone-icon-wrap">
            <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="17 8 12 3 7 8"></polyline><line x1="12" y1="3" x2="12" y2="15"></line></svg>
          </div>
          <h3 class="dropzone-title">Drop Images Here or Click to Browse</h3>
          <p class="dropzone-desc">Supports PNG, JPG, WebP, AVIF, GIF, BMP · Batch compress multiple files at once</p>
          <p class="dropzone-subtext" style="margin-top: 8px;">100% local in your browser using HTML5 Canvas. Your images never leave your device.</p>
        </div>

        <!-- Settings Bar -->
        <div class="card-premium img-comp-controls" id="imgCompControls" style="display: none;">
          <div class="img-comp-controls-grid">
            <div class="form-group" style="margin-bottom: 0;">
              <label for="imgFormatSelect">Output Format</label>
              <select id="imgFormatSelect" class="input-premium">
                <option value="image/webp" selected>WebP (Best compression)</option>
                <option value="image/jpeg">JPEG (Universal photos)</option>
                <option value="image/png">PNG (Lossless)</option>
              </select>
            </div>

            <div class="form-group" style="margin-bottom: 0;">
              <label for="imgMaxWidthSelect">Max Width</label>
              <select id="imgMaxWidthSelect" class="input-premium">
                <option value="0" selected>Original dimensions</option>
                <option value="1920">1920 px (Full HD)</option>
                <option value="1280">1280 px (Web)</option>
                <option value="800">800 px (Compact)</option>
              </select>
            </div>

            <div class="form-group img-quality-group" id="imgQualityGroup" style="margin-bottom: 0;">
              <label for="imgQualityRange">
                <span>Quality</span>
                <span id="imgQualityValue" class="img-quality-badge">80%</span>
              </label>
              <input type="range" id="imgQualityRange" min="10" max="100" step="5" value="80">
            </div>
          </div>

          <div class="img-comp-summary-bar">
            <div class="img-comp-totals" id="imgCompTotals"></div>
            <div class="img-comp-batch-actions">
              <button type="button" id="imgAddMoreBtn" class="btn-secondary">Add More</button>
              <button type="button" id="imgDownloadAllBtn" class="btn-primary">Download All</button>
              <button type="button" id="imgClearAllBtn" class="btn-danger">Clear</button>
            </div>
          </div>
        </div>

        <!-- Results List -->
        <div class="img-comp-list" id="imgCompList"></div>
      </div>
    `;

    this.initEvents(container);
  },

  initEvents(container) {
    const dropzone = container.querySelector('#imgCompDropzone');
    const fileInput = container.querySelector('#imgCompFileInput');
    const controls = container.querySelector('#imgCompControls');
    const formatSelect = container.querySelector('#imgFormatSelect');
    const maxWidthSelect = container.querySelector('#imgMaxWidthSelect');
    const qualityGroup = container.querySelector('#imgQualityGroup');
    const qualityRange = container.querySelector('#imgQualityRange');
    const qualityValue = container.querySelector('#imgQualityValue');
    const totalsEl = container.querySelector('#imgCompTotals');
    const listEl = container.querySelector('#imgCompList');
    const addMoreBtn = container.querySelector('#imgAddMoreBtn');
    const downloadAllBtn = container.querySelector('#imgDownloadAllBtn');
    const clearAllBtn = container.querySelector('#imgClearAllBtn');

    // Stored items: { id, file, img, outputUrl, outputBlob, outputName, outWidth, outHeight }
    let items = [];
    let nextId = 1;
    let processRunId = 0;

    const trackUrl = (url) => {
      this._objectUrls.push(url);
      return url;
    };

    const revokeItemUrl = (item) => {
      if (item.outputUrl) {
        URL.revokeObjectURL(item.outputUrl);
        this._objectUrls = this._objectUrls.filter((u) => u !== item.outputUrl);
        item.outputUrl = null;
      }
    };

    const getSettings = () => ({
      mimeType: formatSelect.value,
      quality: Number(qualityRange.value) / 100,
      maxWidth: Number(maxWidthSelect.value) || 0,
    });

    async function reprocessAll() {
      const runId = ++processRunId;
      const settings = getSettings();

      qualityGroup.style.opacity = settings.mimeType === 'image/png' ? '0.45' : '1';
      qualityRange.disabled = settings.mimeType === 'image/png';
      qualityValue.textContent =
        settings.mimeType === 'image/png' ? 'Lossless' : `${qualityRange.value}%`;

      if (items.length === 0) {
        controls.style.display = 'none';
        dropzone.style.display = 'block';
        listEl.innerHTML = '';
        return;
      }

      controls.style.display = 'flex';
      dropzone.style.display = 'none';

      for (const item of items) {
        if (runId !== processRunId) return;
        try {
          const { blob, width, height } = await compressSingleImage(
            item.img,
            settings
          );
          if (runId !== processRunId) return;
          revokeItemUrl(item);
          item.outputBlob = blob;
          item.outputUrl = trackUrl(URL.createObjectURL(blob));
          item.outputName = formatCompressedFilename(
            item.file.name,
            settings.mimeType
          );
          item.outWidth = width;
          item.outHeight = height;
          item.error = null;
        } catch (err) {
          console.error('Compression error:', err);
          item.error = 'Failed to compress';
        }
      }

      if (runId !== processRunId) return;
      renderResults();
    }

    function renderResults() {
      let totalOrig = 0;
      let totalOut = 0;

      listEl.innerHTML = items
        .map((item) => {
          totalOrig += item.file.size;
          const outSize = item.outputBlob ? item.outputBlob.size : 0;
          totalOut += outSize;
          const savings = calculateSavings(item.file.size, outSize);
          const savingsClass = savings >= 0 ? 'savings-positive' : 'savings-negative';
          const savingsText = savings >= 0 ? `-${savings}%` : `+${Math.abs(savings)}%`;

          return `
            <div class="img-comp-item" data-id="${item.id}">
              <div class="img-comp-thumb">
                ${item.outputUrl ? `<img src="${item.outputUrl}" alt="${escapeHtml(item.file.name)}">` : ''}
              </div>
              <div class="img-comp-info">
                <div class="img-comp-name" title="${escapeHtml(item.outputName || item.file.name)}">${escapeHtml(item.outputName || item.file.name)}</div>
                <div class="img-comp-stats">
                  <span>${item.img.naturalWidth}×${item.img.naturalHeight}${item.outWidth && (item.outWidth !== item.img.naturalWidth || item.outHeight !== item.img.naturalHeight) ? ` → ${item.outWidth}×${item.outHeight}` : ''} px</span>
                  <span>·</span>
                  <span>${formatBytes(item.file.size)} → <strong>${formatBytes(outSize)}</strong></span>
                  <span class="img-savings-pill ${savingsClass}">${savingsText}</span>
                </div>
              </div>
              <div class="img-comp-item-actions">
                ${
                  item.outputUrl
                    ? `<a href="${item.outputUrl}" download="${escapeHtml(item.outputName)}" class="btn-secondary img-download-one">Download</a>`
                    : `<span style="color: var(--danger); font-size: 0.85rem;">${escapeHtml(item.error || 'Error')}</span>`
                }
                <button type="button" class="img-remove-btn" data-remove-id="${item.id}" aria-label="Remove image" title="Remove">×</button>
              </div>
            </div>
          `;
        })
        .join('');

      const totalSavings = calculateSavings(totalOrig, totalOut);
      const totalLabel =
        totalSavings >= 0 ? `Saved ${totalSavings}%` : `+${Math.abs(totalSavings)}%`;
      totalsEl.innerHTML = `
        <span><strong>${items.length}</strong> ${items.length === 1 ? 'image' : 'images'}</span>
        <span>·</span>
        <span>${formatBytes(totalOrig)} → <strong>${formatBytes(totalOut)}</strong></span>
        <span class="img-savings-pill ${totalSavings >= 0 ? 'savings-positive' : 'savings-negative'}">${totalLabel}</span>
      `;
      downloadAllBtn.style.display = items.length > 1 ? 'inline-flex' : 'none';
    }

    async function handleFiles(fileList) {
      const validFiles = Array.from(fileList).filter(isValidImageFile);
      if (validFiles.length === 0) {
        alert('Please select valid image files (PNG, JPG, WebP, GIF, BMP, or AVIF).');
        return;
      }

      for (const file of validFiles) {
        try {
          const img = await loadImageElement(file);
          items.push({
            id: nextId++,
            file,
            img,
            outputUrl: null,
            outputBlob: null,
            outputName: null,
            outWidth: img.naturalWidth,
            outHeight: img.naturalHeight,
            error: null,
          });
        } catch (err) {
          console.error(err);
        }
      }

      fileInput.value = '';
      reprocessAll();
    }

    dropzone.addEventListener('click', () => fileInput.click());
    addMoreBtn.addEventListener('click', () => fileInput.click());

    dropzone.addEventListener('dragover', (e) => {
      e.preventDefault();
      dropzone.classList.add('dragover');
    });

    dropzone.addEventListener('dragleave', () => {
      dropzone.classList.remove('dragover');
    });

    dropzone.addEventListener('drop', (e) => {
      e.preventDefault();
      dropzone.classList.remove('dragover');
      if (e.dataTransfer.files?.length) {
        handleFiles(e.dataTransfer.files);
      }
    });

    fileInput.addEventListener('change', (e) => {
      if (e.target.files?.length) {
        handleFiles(e.target.files);
      }
    });

    formatSelect.addEventListener('change', reprocessAll);
    maxWidthSelect.addEventListener('change', reprocessAll);
    qualityRange.addEventListener('input', () => {
      qualityValue.textContent = `${qualityRange.value}%`;
    });
    qualityRange.addEventListener('change', reprocessAll);

    listEl.addEventListener('click', (e) => {
      const removeBtn = e.target.closest('.img-remove-btn');
      if (!removeBtn) return;
      const id = Number(removeBtn.getAttribute('data-remove-id'));
      const idx = items.findIndex((it) => it.id === id);
      if (idx !== -1) {
        revokeItemUrl(items[idx]);
        items.splice(idx, 1);
        if (items.length === 0) {
          reprocessAll();
        } else {
          renderResults();
        }
      }
    });

    downloadAllBtn.addEventListener('click', () => {
      items.forEach((item, idx) => {
        if (!item.outputUrl) return;
        setTimeout(() => {
          const link = document.createElement('a');
          link.href = item.outputUrl;
          link.download = item.outputName;
          link.click();
        }, idx * 120);
      });
    });

    clearAllBtn.addEventListener('click', () => {
      items.forEach(revokeItemUrl);
      items = [];
      reprocessAll();
    });
  },

  destroy() {
    this._objectUrls.forEach((url) => URL.revokeObjectURL(url));
    this._objectUrls = [];
  },
};
