import { createNews, getNews, updateNews } from '../api.js';
import { setTitle, showLoadError, showState } from '../render.js';
import { queueToast } from '../toast.js';

const form = document.getElementById('editor-form');
const state = document.getElementById('editor-state');
const submit = document.getElementById('submit');
const formError = document.getElementById('form-error');
const titleInput = document.getElementById('title');
const contentInput = document.getElementById('content');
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

const snapshot = () => JSON.stringify([titleInput.value, contentInput.value]);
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
}

async function save(event) {
  event.preventDefault();
  formError.hidden = true;

  const firstInvalid = findFirstInvalid();
  if (firstInvalid) {
    firstInvalid.input.focus();
    return;
  }

  setBusy(true);
  const body = {
    // Headlines are a single line even though the field wraps.
    title: titleInput.value.trim().replace(/\s+/g, ' '),
    content: contentInput.value.trim()
  };
  try {
    const result = editId ? await updateNews(editId, body) : await createNews(body);
    window.removeEventListener('beforeunload', warnBeforeLeaving);
    queueToast(result.message);
    window.location.assign(`/news/${result.id}`);
  } catch (error) {
    setBusy(false);
    formError.textContent = error.message;
    formError.hidden = false;
    formError.scrollIntoView({ block: 'center' });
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
