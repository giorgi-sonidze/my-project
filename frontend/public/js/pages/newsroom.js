import { deleteNews, listNews } from '../api.js';
import { metaText, toSortedArticles } from '../article.js';
import { cloneTemplate, fillPlate, showLoadError, showNoNews } from '../render.js';
import { showToast } from '../toast.js';

const list = document.getElementById('newsroom-list');
const count = document.getElementById('result-count');
const dialog = document.getElementById('delete-dialog');
const dialogError = document.getElementById('delete-error');
const confirmButton = document.getElementById('delete-confirm');
const cancelButton = document.getElementById('delete-cancel');

let articles = [];
let pending = null;

function createRow(article) {
  const { root, slot } = cloneTemplate('tpl-desk-row');
  root.dataset.tone = article.tone;
  fillPlate(slot('plate'), article);
  slot('title').textContent = article.title;
  slot('title').href = article.url;
  slot('meta').textContent = metaText(article);
  slot('edit').href = `/newsroom/${article.id}/edit`;
  slot('edit').setAttribute('aria-label', `რედაქტირება: ${article.title}`);
  slot('delete').setAttribute('aria-label', `წაშლა: ${article.title}`);
  slot('delete').addEventListener('click', () => openDialog(article));
  return root;
}

function render() {
  list.setAttribute('aria-busy', 'false');
  if (articles.length === 0) {
    count.textContent = '';
    showNoNews(list);
    return;
  }
  count.textContent = `სულ ${articles.length} სიახლე`;
  const rows = document.createElement('ul');
  rows.append(...articles.map(createRow));
  list.replaceChildren(rows);
}

function openDialog(article) {
  pending = article;
  document.getElementById('delete-name').textContent = article.title;
  dialogError.hidden = true;
  dialog.showModal();
}

function setBusy(isBusy) {
  confirmButton.disabled = isBusy;
  cancelButton.disabled = isBusy;
  confirmButton.textContent = isBusy ? 'იშლება…' : 'წაშლა';
}

async function confirmDelete() {
  const { id } = pending;
  setBusy(true);
  try {
    const { message } = await deleteNews(id);
    showToast(message);
  } catch (error) {
    if (error.status !== 404) {
      dialogError.textContent = error.message;
      dialogError.hidden = false;
      return;
    }
    // Someone else already deleted it: the goal is met, so just drop the row.
    showToast('ეს სიახლე უკვე წაშლილი იყო.');
  } finally {
    setBusy(false);
  }
  articles = articles.filter((article) => article.id !== id);
  dialog.close();
  render();
  // The button that opened the dialog is gone, so give focus a stable home.
  document.getElementById('main').focus({ preventScroll: true });
}

confirmButton.addEventListener('click', confirmDelete);
cancelButton.addEventListener('click', () => dialog.close());
dialog.addEventListener('cancel', (event) => {
  if (confirmButton.disabled) event.preventDefault();
});

try {
  articles = toSortedArticles(await listNews());
  render();
} catch (error) {
  count.textContent = '';
  showLoadError(list, error);
}
