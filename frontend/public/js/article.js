/**
 * Turns a raw API row into what the views need.
 *
 * The API guarantees only id, title and content. Because it runs SELECT *, the
 * table may also return a date or an image; those are used when present and
 * left out of the page when not.
 */

const DATE_FIELDS = ['published_at', 'created_at'];
const IMAGE_FIELDS = ['image_url', 'image'];
const WORDS_PER_MINUTE = 180;
const TONE_COUNT = 6;

// Spelled out because browsers do not reliably ship Georgian locale data.
const MONTHS = [
  'იანვარი', 'თებერვალი', 'მარტი', 'აპრილი', 'მაისი', 'ივნისი',
  'ივლისი', 'აგვისტო', 'სექტემბერი', 'ოქტომბერი', 'ნოემბერი', 'დეკემბერი'
];

const firstValue = (row, fields) => fields.map((field) => row[field]).find(Boolean) ?? null;

function parseDate(value) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function parseImage(value) {
  if (typeof value !== 'string') return null;
  try {
    const url = new URL(value, window.location.origin);
    return ['http:', 'https:'].includes(url.protocol) ? url.href : null;
  } catch {
    return null;
  }
}

/** First letter of the headline, used as the cover artwork. */
function coverLetter(title) {
  const letter = Array.from(title).find((char) => /[\p{L}\p{N}]/u.test(char)) ?? 'გ';
  // Georgian is left as is: upper-casing would switch it to Mtavruli forms.
  return /\p{Script=Latin}/u.test(letter) ? letter.toUpperCase() : letter;
}

export function toArticle(row) {
  const title = String(row.title ?? '').trim();
  const content = String(row.content ?? '').trim();
  const words = content.split(/\s+/).filter(Boolean).length;
  const id = Number(row.id);

  return {
    id,
    title,
    content,
    paragraphs: content.split(/\s*\n\s*/).filter(Boolean),
    date: parseDate(firstValue(row, DATE_FIELDS)),
    image: parseImage(firstValue(row, IMAGE_FIELDS)),
    minutes: Math.max(1, Math.round(words / WORDS_PER_MINUTE)),
    letter: coverLetter(title),
    tone: id % TONE_COUNT,
    url: `/news/${id}`
  };
}

/** Newest first: by date when every row has one, otherwise by id. */
export function toSortedArticles(rows) {
  const articles = rows.map(toArticle);
  const hasDates = articles.every((article) => article.date);
  return articles.sort((a, b) => (hasDates && b.date - a.date) || b.id - a.id);
}

export function excerpt(article, maxLength = 170) {
  const text = article.paragraphs.join(' ');
  if (text.length <= maxLength) return text;
  const cut = text.slice(0, maxLength);
  const lastSpace = cut.lastIndexOf(' ');
  return `${cut.slice(0, lastSpace > 0 ? lastSpace : maxLength).replace(/[\s,.;:–-]+$/, '')}…`;
}

export function formatDate(date) {
  return `${date.getDate()} ${MONTHS[date.getMonth()]}, ${date.getFullYear()}`;
}

export function metaText(article) {
  const readingTime = `${article.minutes} წუთის საკითხავი`;
  return article.date ? `${formatDate(article.date)} – ${readingTime}` : readingTime;
}
