const express = require('express');
const router = express.Router();

router.get('/', (req, res) => res.render('index'));
router.get('/news', (req, res) => res.render('news'));
router.get('/news/:id', (req, res) => res.render('news-details'));
router.get('/newsroom', (req, res) => res.render('newsroom'));
router.get('/newsroom/new', (req, res) => res.render('editor'));
router.get('/newsroom/:id/edit', (req, res) => res.render('editor'));

module.exports = router;