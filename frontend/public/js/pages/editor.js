import { createNews, getNews, updateNews } from '../api.js';
import { toArticle } from '../article.js';
import { createImageField } from '../image-field.js';
import { setTitle, showLoadError, showState } from '../render.js';
import { queueToast } from '../toast.js';

/*
 * PUT /api/news/:id accepts an 'image' file, but updateNews in
 * src/services/news.service.js saves only title and content: the file is
 * written to disk and never linked to the story. Until the server stores it,
 * editing keeps the current photo and offers no replacement, so authors are not
 * told a photo changed when it did not. Set to true once the server saves it;
 * the editor then sends the new file with the edit and shows both photos.
 */
const SERVER_REPLACES_IMAGE_ON_UPDATE = false;

const form = document.getElementById('editor-form');
const state = document.getElementById('editor-state');
const submit = document.getElementById('submit');
const formError = document.getElementById('form-error');
const titleInput = document.getElementById('title');
const contentInput = document.getElementById('content');
const progress = document.getElementById('upload-progress');
const progressBar = document.getElementById('upload-bar');
const progressText = document.getElementById('upload-text');
const imageField = createImageField(document.getElementById('image-field'));
const fields = [
  { input: titleInput, error: document.getElementById('title-error'), message: 'შეიყვანეთ სათაური.' },
  { input: contentInput, error: document.getElementById('content-error'), message: 'შეიყვანეთ ტექსტი.' }
];

// /newsroom/:id/edit has an id; /newsroom/new does not.
const idSegment = window.location.pathname.match(/^\/newsroom\/([^/]+)\/edit\/?$/)?.[1];
const editId = idSegment ? decodeURIComponent(idSegment) : null;
const labels = editId
  ? { page: 'სიახლის რედაქტირება', submit: 'ცვლილებების შენახვა', busy: 'ინახება…' }
  : { page: 'ახალი სიახლე', submit: 'გამოქვეყნება', busy: 'ქვეყნდება…' };

const snapshot = () => JSON.stringify([titleInput.value, contentInput.value, imageField.signature]);
let saved = snapshot();

function warnBeforeLeaving(event) {
  if (snapshot() !== saved) event.preventDefault();
}

function setFieldError({ input, error, message }, isInvalid) {
  input.setAttribute('aria-invalid', String(isInvalid));
  error.textContent = isInvalid ? message : '';
  error.hidden = !isInvalid;
}

/** Marks empty fields and returns the first one, if any. */
function findFirstInvalid() {
  const invalid = fields.filter((field) => {
    const isEmpty = field.input.value.trim() === '';
    setFieldError(field, isEmpty);
    return isEmpty;
  });
  return invalid[0];
}

function setBusy(isBusy) {
  submit.disabled = isBusy;
  submit.textContent = isBusy ? labels.busy : labels.submit;
  imageField.setBusy(isBusy);
  if (!isBusy) progress.hidden = true;
}

function showProgress(fraction) {
  const percent = Math.round(fraction * 100);
  progress.hidden = false;
  progressBar.value = percent;
  // Once the bytes are sent the server still has to store the file and the story.
  progressText.textContent = percent < 100 ? `ფოტო იტვირთება: ${percent}%` : 'ფოტო აიტვირთა, სიახლე ინახება…';
}

/** The server's word on the photo, not the file the author picked. */
function confirmation(result, image) {
  if (image && !result.image_url) return `${result.message} ფოტო კი ვერ შეინახა.`;
  return result.message;
}

async function save(event) {
  event.preventDefault();
  formError.hidden = true;

  const firstInvalid = findFirstInvalid();
  if (firstInvalid) {
    firstInvalid.input.focus();
    return;
  }

  const image = imageField.file;
  setBusy(true);
  if (image) showProgress(0);
  const body = {
    // Headlines are a single line even though the field wraps.
    title: titleInput.value.trim().replace(/\s+/g, ' '),
    content: contentInput.value.trim()
  };
  try {
    const options = { image, onProgress: showProgress };
    const result = editId ? await updateNews(editId, body, options) : await createNews(body, options);
    window.removeEventListener('beforeunload', warnBeforeLeaving);
    queueToast(editId ? result.message : confirmation(result, image));
    window.location.assign(`/news/${result.id}`);
  } catch (error) {
    setBusy(false);
    formError.textContent = error.message;
    formError.hidden = false;
    formError.scrollIntoView({ block: 'center' });
  }
}

function showCurrentImage(url) {
  imageField.showCurrent(url);
  imageField.setChoosable(SERVER_REPLACES_IMAGE_ON_UPDATE);
  if (!SERVER_REPLACES_IMAGE_ON_UPDATE) {
    const note = document.getElementById('image-update-note');
    note.textContent = url
      ? 'რედაქტირებისას ფოტოს შეცვლა ჯერ შეუძლებელია: სერვერი ახალ ფოტოს მხოლოდ სიახლის დამატებისას ინახავს.'
      : 'რედაქტირებისას ფოტოს დამატება ჯერ შეუძლებელია: სერვერი ფოტოს მხოლოდ სიახლის დამატებისას ინახავს.';
    note.hidden = false;
    // Its formats and size limit only apply to choosing a photo.
    document.getElementById('image-hint').hidden = true;
  }
}

function showForm() {
  state.replaceChildren();
  saved = snapshot();
  form.hidden = false;
}

setTitle(labels.page);
document.getElementById('editor-title').textContent = labels.page;
setBusy(false);

form.addEventListener('submit', save);
fields.forEach((field) => field.input.addEventListener('input', () => setFieldError(field, false)));
window.addEventListener('beforeunload', warnBeforeLeaving);

if (!editId) {
  showForm();
} else {
  state.textContent = 'სიახლე იტვირთება…';
  try {
    const row = await getNews(editId);
    titleInput.value = row.title ?? '';
    contentInput.value = row.content ?? '';
    showCurrentImage(toArticle(row).image);
    showForm();
  } catch (error) {
    if (error.status === 404) {
      showState(state, {
        title: 'სიახლე ვერ მოიძებნა',
        text: 'შესაძლოა, ის უკვე წაიშალა.',
        action: { label: 'რედაქციაში დაბრუნება', href: '/newsroom' }
      });
    } else {
      showLoadError(state, error, 'სიახლე ვერ ჩაიტვირთა');
    }
  }
}
