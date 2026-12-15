const express = require('express');
const newsController = require('../controllers/news.controller');
const upload = require('../middlewares/upload.middleware');

const router = express.Router();

router.get('/', newsController.getAll);
router.get('/:id', newsController.getOne);
router.post('/', upload.single('image'), newsController.create);
router.put('/:id', upload.single('image'), newsController.update);
router.delete('/:id', newsController.remove);

module.exports = router;