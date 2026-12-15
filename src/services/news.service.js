const newsRepository = require('../repositories/news.repository');

class AppError extends Error {
  constructor(message, statusCode) {
    super(message);
    this.statusCode = statusCode;
  }
}

function validateNewsInput(title, content) {
  if (!title || !content) {
    throw new AppError('სათაური და ტექსტი სავალდებულოა!', 400);
  }
}

async function getAllNews() {
  return newsRepository.findAll();
}

async function getNewsById(id) {
  const item = await newsRepository.findById(id);
  if (!item) {
    throw new AppError('სიახლე ვერ მოიძებნა!', 404);
  }
  return item;
}

async function createNews({ title, content, file }) {
  validateNewsInput(title, content);

  const imageUrl = file ? `/assets/uploads/${file.filename}` : null;

  return newsRepository.create({
    title,
    content,
    imageUrl,
  });
}

async function updateNews(id, data) {
  const { title, content } = data || {};
  validateNewsInput(title, content);

  const updated = await newsRepository.updateById(id, { title, content });
  if (!updated) {
    throw new AppError('ამ ID-ით სიახლე ვერ მოიძებნა!', 404);
  }

  return { id, title, content };
}

async function deleteNews(id) {
  const deleted = await newsRepository.deleteById(id);
  if (!deleted) {
    throw new AppError('ამ ID-ით სიახლე ვერ მოიძებნა!', 404);
  }
}



module.exports = {
  getAllNews,
  getNewsById,
  createNews,
  updateNews,
  deleteNews,
};