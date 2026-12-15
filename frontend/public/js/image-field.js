/**
 * The editor's photo field: drag and drop or click to choose, preview, details
 * and removal. It only picks and checks a file; editor.js sends it.
 *
 * The limits mirror src/middlewares/upload.middleware.js so authors hear about
 * a problem before uploading. The server still checks every file itself.
 */

const ACCEPTED_TYPES = {
  'image/jpeg': 'JPG',
  'image/png': 'PNG',
  'image/webp': 'WEBP',
  'image/gif': 'GIF'
};
const MAX_BYTES = 5 * 1024 * 1024;

const MESSAGES = {
  type: 'დასაშვებია მხოლოდ ფოტო ფაილები (JPG, PNG, WEBP, GIF).',
  size: (size) => `ფაილი ${formatBytes(size)}-ია. მაქსიმალური ზომაა ${formatBytes(MAX_BYTES)}.`,
  many: 'ჩააგდეთ მხოლოდ ერთი ფოტო.',
  unreadable: 'ფაილი ვერ წაიკითხა როგორც ფოტო. შესაძლოა, ის დაზიანებულია.'
};

export function formatBytes(bytes) {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1).replace(/\.0$/, '')} მბ`;
  return `${Math.max(1, Math.round(bytes / 1024))} კბ`;
}

/** Resolves with the image's pixel size, or null when the browser cannot decode it. */
async function readDimensions(url) {
  const image = new Image();
  image.src = url;
  try {
    await image.decode();
    return { width: image.naturalWidth, height: image.naturalHeight };
  } catch {
    return null;
  }
}

/**
 * @param {HTMLElement} root The .image-field element from editor.ejs.
 * @param {{ onChange?: () => void }} [options]
 */
export function createImageField(root, { onChange } = {}) {
  const part = (name) => root.querySelector(`[data-part="${name}"]`);
  const input = part('input');
  const dropzone = part('dropzone');
  const preview = part('preview');
  const previewImage = part('preview-image');
  const current = part('current');
  const currentImage = part('current-image');
  const error = part('error');

  let file = null;
  let previewUrl = null;
  let hasCurrent = false;
  let currentUrl = null;
  let canChoose = true;
  let busy = false;
  const acceptsFiles = () => canChoose && !busy;
  // Picks finish asynchronously; only the newest one may update the field.
  let pickCount = 0;

  input.accept = Object.keys(ACCEPTED_TYPES).join(',');

  function setError(message) {
    error.textContent = message ?? '';
    error.hidden = !message;
    input.setAttribute('aria-invalid', String(Boolean(message)));
  }

  function render() {
    root.dataset.state = file ? 'selected' : 'empty';
    preview.hidden = !file;
    dropzone.hidden = Boolean(file) || !canChoose;
    current.hidden = !hasCurrent;
    current.classList.toggle('is-replaced', Boolean(file));
    let status = '';
    if (file) status = currentUrl ? 'შენახვისას შეიცვლება ახლით' : 'შენახვისას დაემატება ახალი ფოტო';
    else if (currentUrl) status = 'შენახვისას უცვლელი დარჩება';
    part('current-status').textContent = status;
    part('current-status').hidden = !status;
  }

  function clear({ silent = false } = {}) {
    pickCount += 1;
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    previewUrl = null;
    file = null;
    input.value = '';
    previewImage.removeAttribute('src');
    render();
    if (!silent) onChange?.();
  }

  async function pick(candidate) {
    setError(null);
    if (!(candidate.type in ACCEPTED_TYPES)) {
      setError(MESSAGES.type);
      input.value = '';
      return;
    }
    if (candidate.size > MAX_BYTES) {
      setError(MESSAGES.size(candidate.size));
      input.value = '';
      return;
    }

    const pickId = ++pickCount;
    const url = URL.createObjectURL(candidate);
    root.classList.add('is-reading');
    const dimensions = await readDimensions(url);
    root.classList.remove('is-reading');
    if (pickId !== pickCount) {
      URL.revokeObjectURL(url);
      return;
    }
    if (!dimensions) {
      URL.revokeObjectURL(url);
      setError(MESSAGES.unreadable);
      input.value = '';
      return;
    }

    if (previewUrl) URL.revokeObjectURL(previewUrl);
    previewUrl = url;
    file = candidate;
    previewImage.src = url;
    part('name').textContent = candidate.name;
    part('name').title = candidate.name;
    part('details').textContent = [
      ACCEPTED_TYPES[candidate.type],
      formatBytes(candidate.size),
      `${dimensions.width} × ${dimensions.height} პიქსელი`
    ].join(' · ');
    render();
    onChange?.();
  }

  function pickFrom(files) {
    if (!acceptsFiles() || !files || files.length === 0) return;
    if (files.length > 1) {
      setError(MESSAGES.many);
      return;
    }
    pick(files[0]);
  }

  input.addEventListener('change', () => pickFrom(input.files));
  part('replace').addEventListener('click', () => input.click());
  part('remove').addEventListener('click', () => {
    setError(null);
    clear();
    input.focus();
  });

  // The whole field accepts drops, so a chosen photo can be swapped by dropping another.
  let dragDepth = 0;
  const isFileDrag = (event) => event.dataTransfer?.types.includes('Files');
  root.addEventListener('dragenter', (event) => {
    if (!acceptsFiles() || !isFileDrag(event)) return;
    event.preventDefault();
    dragDepth += 1;
    root.classList.add('is-dragging');
  });
  root.addEventListener('dragover', (event) => {
    if (!acceptsFiles() || !isFileDrag(event)) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = 'copy';
  });
  root.addEventListener('dragleave', () => {
    dragDepth = Math.max(0, dragDepth - 1);
    if (dragDepth === 0) root.classList.remove('is-dragging');
  });
  root.addEventListener('drop', (event) => {
    event.preventDefault();
    dragDepth = 0;
    root.classList.remove('is-dragging');
    pickFrom(event.dataTransfer.files);
  });

  // A file dropped beside the field would otherwise open in the tab and lose the draft.
  ['dragover', 'drop'].forEach((type) => window.addEventListener(type, (event) => {
    if (isFileDrag(event) && !root.contains(event.target)) event.preventDefault();
  }));

  currentImage.addEventListener('error', () => {
    current.classList.add('is-broken');
    part('current-fallback').textContent = 'შენახული ფოტო ვერ ჩაიტვირთა';
  });

  render();

  return {
    /** The chosen file, or null. */
    get file() { return file; },

    /** A value that changes whenever the choice does, for unsaved-change checks. */
    get signature() { return file ? `${file.name}:${file.size}:${file.lastModified}` : ''; },

    /**
     * Shows the photo saved with the story (edit mode).
     * @param {string | null} url Already checked by article.js.
     */
    showCurrent(url) {
      hasCurrent = true;
      currentUrl = url;
      current.classList.toggle('is-empty', !url);
      current.classList.remove('is-broken');
      part('current-fallback').textContent = 'ამ სიახლეს ფოტო არ აქვს';
      if (url) currentImage.src = url;
      else currentImage.removeAttribute('src');
      render();
    },

    /** Whether a new photo may be chosen. */
    setChoosable(isChoosable) {
      canChoose = isChoosable;
      if (!isChoosable) clear({ silent: true });
      render();
    },

    /** Locks the controls while the form is being sent. */
    setBusy(isBusy) {
      busy = isBusy;
      root.classList.toggle('is-busy', isBusy);
      input.disabled = isBusy;
      part('replace').disabled = isBusy;
      part('remove').disabled = isBusy;
    },

    focus() { input.focus(); },

    setError
  };
}
