/** Clones the <template> markup from views/partials/templates.ejs and fills it. */

import { excerpt, metaText } from './article.js';

export function cloneTemplate(id) {
  const root = document.getElementById(id).content.firstElementChild.cloneNode(true);
  const slot = (name) => root.querySelector(`[data-slot="${name}"]`);
  return { root, slot };
}

/**
 * Fills a cover with the story's photo, or with its letter when there is no
 * photo or the photo fails to load, so a broken image is never shown.
 * @param {{ eager?: boolean }} options Eager for the first cover on screen.
 */
export function fillPlate(plate, article, { eager = false } = {}) {
  const glyph = document.createElement('span');
  glyph.className = 'plate__glyph';
  glyph.textContent = article.letter;
  plate.append(glyph);

  if (article.image) {
    const image = new Image();
    image.className = 'plate__image';
    image.alt = '';
    image.decoding = 'async';
    image.loading = eager ? 'eager' : 'lazy';
    if (eager) image.fetchPriority = 'high';
    plate.classList.add('plate--photo');
    image.addEventListener('load', () => image.classList.add('is-loaded'));
    image.addEventListener('error', () => {
      image.remove();
      plate.classList.remove('plate--photo');
    });
    image.src = article.image;
    plate.append(image);
  }
}

function fillCommon({ root, slot }, article, plateOptions) {
  root.dataset.tone = article.tone;
  slot('title').textContent = article.title;
  slot('meta').textContent = metaText(article);
  fillPlate(slot('plate'), article, plateOptions);
}

function headlineSize(title) {
  if (title.length > 90) return 'long';
  return title.length > 45 ? 'medium' : 'short';
}

/** @param {{ asTeaser?: boolean }} options Teasers add the excerpt and a link. */
export function createHero(article, { asTeaser = false } = {}) {
  const view = cloneTemplate('tpl-hero');
  fillCommon(view, article, { eager: true });
  view.root.dataset.size = headlineSize(article.title);
  if (asTeaser) {
    view.slot('excerpt').textContent = excerpt(article, 220);
    view.slot('link').href = article.url;
  } else {
    view.slot('excerpt').remove();
    view.slot('link').remove();
  }
  return view.root;
}

/** @param {'card' | 'row'} variant */
export function createCard(article, variant = 'card') {
  const view = cloneTemplate('tpl-card');
  fillCommon(view, article);
  view.root.classList.toggle('card--row', variant === 'row');
  view.slot('link').href = article.url;
  view.slot('excerpt').textContent = excerpt(article);
  return view.root;
}

/**
 * Replaces a container's content with an empty or error message.
 * @param {{ title: string, text?: string, action?: { label: string, href?: string, onClick?: () => void } }} state
 */
export function showState(container, { title, text = '', action }) {
  const { root, slot } = cloneTemplate('tpl-state');
  slot('title').textContent = title;
  slot('text').textContent = text;

  if (action) {
    const control = document.createElement(action.href ? 'a' : 'button');
    control.className = 'button button--primary';
    control.textContent = action.label;
    if (action.href) {
      control.href = action.href;
    } else {
      control.type = 'button';
      control.addEventListener('click', action.onClick);
    }
    slot('action').append(control);
  }

  container.replaceChildren(root);
  container.setAttribute('aria-busy', 'false');
}

/** Error state whose button reloads the page, which restarts every request. */
export function showLoadError(container, error, title = 'სიახლეები ვერ ჩაიტვირთა') {
  showState(container, {
    title,
    text: error.message,
    action: { label: 'ხელახლა ცდა', onClick: () => window.location.reload() }
  });
}

/** Shown wherever the whole list is empty. */
export function showNoNews(container) {
  showState(container, {
    title: 'სიახლეები ჯერ არ არის',
    text: 'დაამატეთ პირველი სიახლე და ის აქ გამოჩნდება.',
    action: { label: 'სიახლის დამატება', href: '/newsroom/new' }
  });
}

export function setTitle(text) {
  document.title = `${text} | გიოს ნიუსი`;
}
