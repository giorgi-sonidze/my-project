import { getNews, listNews } from '../api.js';
import { excerpt, toArticle, toSortedArticles } from '../article.js';
import { createCard, createHero, setTitle, showLoadError, showState } from '../render.js';
import { showQueuedToast } from '../toast.js';

const MORE_COUNT = 4;

const hero = document.getElementById('article-hero');
const id = decodeURIComponent(window.location.pathname.split('/').filter(Boolean).pop());

function renderArticle(article) {
  setTitle(article.title);
  document.querySelector('meta[name="description"]').content = excerpt(article);

  hero.replaceChildren(createHero(article));
  hero.setAttribute('aria-busy', 'false');

  document.getElementById('article-body').replaceChildren(...article.paragraphs.map((text) => {
    const paragraph = document.createElement('p');
    paragraph.textContent = text;
    return paragraph;
  }));
  document.getElementById('article').hidden = false;
}

async function renderMore(currentId) {
  try {
    const others = toSortedArticles(await listNews())
      .filter((article) => article.id !== currentId)
      .slice(0, MORE_COUNT);
    if (others.length === 0) return;
    document.getElementById('more-list')
      .replaceChildren(...others.map((article) => createCard(article, 'row')));
    document.getElementById('more').hidden = false;
  } catch {
    // The article itself is readable, so a missing "more" list is not an error.
  }
}

showQueuedToast();

try {
  const article = toArticle(await getNews(id));
  renderArticle(article);
  await renderMore(article.id);
} catch (error) {
  if (error.status === 404) {
    setTitle('სიახლე ვერ მოიძებნა');
    showState(hero, {
      title: 'სიახლე ვერ მოიძებნა',
      text: 'შესაძლოა, ის წაიშალა ან ბმული არასწორია.',
      action: { label: 'ყველა სიახლე', href: '/news' }
    });
  } else {
    showLoadError(hero, error, 'სტატია ვერ ჩაიტვირთა');
  }
}
