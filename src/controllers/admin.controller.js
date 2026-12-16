const authService = require('../services/auth.service');

async function register(req, res, next) {
  try {
    const admin = await authService.registerAdmin(req.body);
    res.status(201).json({
      message: 'ადმინი წარმატებით დარეგისტრირდა!',
      admin,
    });
  } catch (error) {
    next(error);
  }
}

async function login(req, res, next) {
  try {
    const result = await authService.loginAdmin(req.body);
    res.json({
      message: 'ავტორიზაცია წარმატებულია!',
      ...result,
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  register,
  login,
};