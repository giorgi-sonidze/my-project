# Connecting the frontend to the Express server

For the backend developer. The frontend lives entirely in `frontend/` and no backend file has been changed. Until the three steps below are applied, the pages cannot be opened, because the server has no template engine, static folder or page routes.

## 1. Install EJS

```bash
npm install ejs
```

This updates `package.json` and `package-lock.json`.

## 2. Configure views and static files

In `server.js`, add the `path` import at the top:

```js
const path = require('path');
```

Then add this directly after `app.use(express.json());`:

```js
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'frontend', 'views'));
app.use('/assets', express.static(path.join(__dirname, 'frontend', 'public')));
```

The `/assets` prefix is required: the templates load CSS, JavaScript, fonts and images from it.

## 3. Add the page routes

Add these before `app.listen(...)`:

```js
app.get('/', (req, res) => res.render('index'));
app.get('/news', (req, res) => res.render('news'));
app.get('/news/:id', (req, res) => res.render('news-details'));
app.get('/newsroom', (req, res) => res.render('newsroom'));
app.get('/newsroom/new', (req, res) => res.render('editor'));
app.get('/newsroom/:id/edit', (req, res) => res.render('editor'));
```

The templates need no data from the routes. Each page reads its id from the URL and calls `/api/news` itself. The existing API routes stay as they are.

## Check that it works

1. Run `npm start` with a valid `.env`.
2. Open `http://localhost:5000/` (or your `PORT`).
3. Open `/newsroom`, add a story, edit it and delete it.

## Before going public

**Protect writing.** `POST`, `PUT` and `DELETE` on `/api/news` have no authentication, so anyone who can reach the server can change or delete stories. The `/newsroom` pages are equally open. Hiding the link in the frontend would not fix this; it has to be enforced on the server.

## Photos

The editor sends a photo the way `src/routes/news.routes.js` expects it: `multipart/form-data` with the file in the `image` field. Without a photo it sends JSON, as before. Every page shows `image_url` from the API and falls back to the letter cover when it is empty or fails to load.

The browser checks type (JPG, PNG, WEBP, GIF) and size (5 MB) before uploading, using the same limits as `src/middlewares/upload.middleware.js`. If those limits change, update `ACCEPTED_TYPES` and `MAX_BYTES` in `public/js/image-field.js`.

What the frontend cannot do until the server changes:

| Server change | Effect |
| --- | --- |
| `image_url` column in the `news` table | `news.repository.js` inserts into `image_url`. Without the column every new story fails with a 500, with or without a photo. |
| `updateNews` saves `req.file` | `PUT` accepts a file but stores only title and content, so the file is written to `uploads/` and never used. The editor therefore shows the current photo and offers no replacement. Once the server saves it, set `SERVER_REPLACES_IMAGE_ON_UPDATE` in `public/js/pages/editor.js` to `true`. |
| Delete the file when its story is deleted or replaced | Files stay in `frontend/public/uploads/` for good. |
| Delete the file when creation fails | A request rejected for a missing title has already saved its photo. |
| Return `400` with a message for multer errors | A file over 5 MB currently returns `500 სერვერის შეცდომა`. The editor blocks such files first, so this only affects other clients. |
| Ignore `frontend/public/uploads/` in git | Uploaded photos would otherwise be committed. |

## Optional API improvements

The frontend works without these.

| Addition | Effect |
| --- | --- |
| `created_at` or `published_at` column in `news` | Dates appear on every story and are used for sorting. Without one, "newest" means highest `id`. |
| `LIMIT`/`OFFSET` on `GET /api/news` | The endpoint returns every story with its full text, which gets slow as the table grows. The frontend would need a small change to use it. |
| A view counter | Needed for a "Popular" section, which is left out because no data supports it. |

`express.json()` accepts bodies up to 100 KB by default, roughly 33,000 Georgian characters. Longer stories are rejected, and the editor tells the author to shorten the text.
