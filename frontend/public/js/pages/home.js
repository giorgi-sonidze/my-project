import { listNews } from '../api.js';
import { toSortedArticles } from '../article.js';
import { createCard, createHero, showLoadError, showNoNews } from '../render.js';

const TOP_COUNT = 3;
const LATEST_COUNT = 8;

const hero = document.getElementById('hero');
const topStories = document.getElementById('top-stories');
const topGrid = document.getElementById('top-stories-grid');
const latest = document.getElementById('latest');

function render([lead, ...rest]) {
  const top = rest.slice(0, TOP_COUNT);
  const remaining = rest.slice(TOP_COUNT, TOP_COUNT + LATEST_COUNT);

  hero.replaceChildren(createHero(lead, { asTeaser: true }));
  hero.setAttribute('aria-busy', 'false');

  topStories.hidden = top.length === 0;
  topGrid.dataset.count = top.length;
  topGrid.replaceChildren(...top.map((article) => createCard(article)));

  latest.hidden = remaining.length === 0;
  document.getElementById('latest-list')
    .replaceChildren(...remaining.map((article) => createCard(article, 'row')));
}

try {
  const articles = toSortedArticles(await listNews());
  if (articles.length > 0) {
    render(articles);
  } else {
    topStories.hidden = true;
    showNoNews(hero);
  }
} catch (error) {
  topStories.hidden = true;
  showLoadError(hero, error);
}
