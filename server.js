require('dotenv').config();
const express = require('express');
const path = require('path');
const db = require('./db');

const app = express();
app.use(express.json());
// EJS Configuration
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'frontend', 'views'));

// Static Files
app.use('/assets', express.static(
    path.join(__dirname, 'frontend', 'public')
));

// ყველა სიახლის წამოღება MySQL ბაზიდან
app.get('/api/news', async (req, res) => {
    try {
        const [rows] = await db.query('SELECT * FROM news');
        res.json(rows);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'სერვერის შეცდომა' });
    }
});

app.get('/api/news/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const [rows] = await db.query('SELECT * FROM news WHERE id = ?', [id]);

    if (rows.length === 0) {
      return res.status(404).json({ message: 'სიახლე ვერ მოიძებნა!' });
    }

    res.json(rows[0]);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'სერვერის შეცდომა' });
  }
});

app.post('/api/news', async (req, res) => {
    try {
        const { title, content } = req.body || {};

        if (!title || !content) {
            return res.status(400).json({ message: 'სათაური და ტექსტი სავალდებულოა!' });
        }

        const [result] = await db.query(
            'INSERT INTO news (title, content) VALUES (?, ?)',
            [title, content]
        );

        res.status(201).json({
            message: 'სიახლე წარმატებით დაემატა!',
            id: result.insertId,
            title: title,
            content: content
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'სერვერის შეცდომა' });
    }
});

app.put('/api/news/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const { title, content } = req.body || {};

        if (!title || !content) {
            return res.status(400).json({ message: 'სათაური და ტექსტი სავალდებულოა!' });
        }

        const [result] = await db.query(
            'UPDATE news SET title = ?, content = ? WHERE id = ?',
            [title, content, id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: 'ამ ID-ით სიახლე ვერ მოიძებნა!' });
        }

        res.json({
            message: 'სიახლე წარმატებით განახლდა!',
            id: id,
            title: title,
            content: content
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'სერვერის შეცდომა' });
    }
});


app.delete('/api/news/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const [result] = await db.query('DELETE FROM news WHERE id = ?', [id]);

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'ამ ID-ით სიახლე ვერ მოიძებნა!' });
    }

    res.json({ message: 'სიახლე წარმატებით წაიშალა!' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'სერვერის შეცდომა' });
  }
});





const PORT = process.env.PORT || 5000;

// ===================================
// FRONTEND ROUTES
// ===================================

// მთავარი გვერდი
app.get('/', (req, res) => {
    res.render('index');
});

// სიახლეების სია
app.get('/news', (req, res) => {
    res.render('news');
});

// კონკრეტული სიახლე
app.get('/news/:id', (req, res) => {
    res.render('news-details');
});

// სიახლეების მართვა
app.get('/newsroom', (req, res) => {
    res.render('newsroom');
});

// ახალი სიახლის დამატება
app.get('/newsroom/new', (req, res) => {
    res.render('editor');
});

// სიახლის რედაქტირება
app.get('/newsroom/:id/edit', (req, res) => {
    res.render('editor');
});

app.listen(PORT, () => {
    console.log(`სერვერი გაეშვა მისამართზე: http://localhost:${PORT}`);
});