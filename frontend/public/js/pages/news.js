import { listNews } from '../api.js';
import { toSortedArticles } from '../article.js';
import { createCard, showLoadError, showNoNews, showState } from '../render.js';

const PAGE_SIZE = 12;

const grid = document.getElementById('news-grid');
const count = document.getElementById('result-count');
const loadMore = document.getElementById('load-more');
const form = document.getElementById('search-form');
const input = document.getElementById('search-input');

let articles = [];
let matches = [];
let shown = 0;

/** Adds the next page of cards and returns the first new one. */
function appendPage() {
  const next = matches.slice(shown, shown + PAGE_SIZE).map((article) => createCard(article));
  grid.append(...next);
  shown += next.length;
  loadMore.hidden = shown >= matches.length;
  return next[0];
}

function clearSearch() {
  input.value = '';
  applySearch();
  input.focus();
}

function applySearch() {
  const query = input.value.trim();
  const needle = query.toLowerCase();
  matches = articles.filter(({ title, content }) => `${title}\n${content}`.toLowerCase().includes(needle));
  shown = 0;
  grid.replaceChildren();

  const url = new URL(window.location.href);
  if (query) url.searchParams.set('q', query);
  else url.searchParams.delete('q');
  window.history.replaceState(null, '', url);

  count.textContent = query ? `ნაპოვნია ${matches.length} სიახლე` : `სულ ${matches.length} სიახლე`;

  if (matches.length > 0) {
    appendPage();
    return;
  }
  loadMore.hidden = true;
  showState(grid, {
    title: `„${query}“ ვერ მოიძებნა`,
    text: 'სცადეთ სხვა სიტყვა ან უფრო მოკლე ფრაზა.',
    action: { label: 'ძიების გასუფთავება', onClick: clearSearch }
  });
}

function hideSearch() {
  count.textContent = '';
  form.hidden = true;
}

input.value = new URLSearchParams(window.location.search).get('q') ?? '';

// Results update while typing, so submitting must not reload the page.
form.addEventListener('submit', (event) => event.preventDefault());

try {
  articles = toSortedArticles(await listNews());
  grid.setAttribute('aria-busy', 'false');
  if (articles.length > 0) {
    applySearch();
    input.addEventListener('input', applySearch);
    loadMore.addEventListener('click', () => appendPage().querySelector('a').focus());
  } else {
    hideSearch();
    showNoNews(grid);
  }
} catch (error) {
  hideSearch();
  showLoadError(grid, error);
}
