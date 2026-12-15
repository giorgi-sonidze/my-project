const newsService = require('../services/news.service');

async function getAll(req, res, next) {
  try {
    const news = await newsService.getAllNews();
    res.json(news);
  } catch (error) {
    next(error);
  }
}

async function getOne(req, res, next) {
  try {
    const item = await newsService.getNewsById(req.params.id);
    res.json(item);
  } catch (error) {
    next(error);
  }
}

async function create(req, res, next) {
  try {
    const created = await newsService.createNews({
      title: req.body?.title,
      content: req.body?.content,
      file: req.file,
    });

    res.status(201).json({
      message: 'სიახლე წარმატებით დაემატა!',
      ...created,
    });
  } catch (error) {
    next(error);
  }
}



async function update(req, res, next) {
  try {
    const updated = await newsService.updateNews(req.params.id, req.body);
    res.json({
      message: 'სიახლე წარმატებით განახლდა!',
      ...updated,
    });
  } catch (error) {
    next(error);
  }
}

async function remove(req, res, next) {
  try {
    await newsService.deleteNews(req.params.id);
    res.json({ message: 'სიახლე წარმატებით წაიშალა!' });
  } catch (error) {
    next(error);
  }
}



module.exports = {
  getAll,
  getOne,
  create,
  update,
  remove,
};