const express = require('express');
const newsController = require('../controllers/news.controller');
const upload = require('../middlewares/upload.middleware');
const authenticate = require('../middlewares/auth.middleware');
const router = express.Router();

router.get('/', newsController.getAll);
router.get('/:id', newsController.getOne);
router.post('/', authenticate, newsController.create);
router.put('/:id', authenticate, newsController.update);
router.delete('/:id', authenticate, newsController.remove);


module.exports = router;