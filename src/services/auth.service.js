const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const adminRepository = require('../repositories/admin.repository');

class AppError extends Error {
  constructor(message, statusCode) {
    super(message);
    this.statusCode = statusCode;
  }
}

async function registerAdmin({ name, email, password }) {
  if (!name || !email || !password) {
    throw new AppError('სახელი, მეილი და პაროლი სავალდებულოა!', 400);
  }

  const existing = await adminRepository.findByEmail(email);
  if (existing) {
    throw new AppError('ამ მეილით ადმინი უკვე არსებობს!', 409);
  }

  const passwordHash = await bcrypt.hash(password, 10);
  return adminRepository.create({ name, email, passwordHash });
}

async function loginAdmin({ email, password }) {
  if (!email || !password) {
    throw new AppError('მეილი და პაროლი სავალდებულოა!', 400);
  }

  const admin = await adminRepository.findByEmail(email);
  if (!admin) {
    throw new AppError('არასწორი მეილი ან პაროლი!', 401);
  }

  const isMatch = await bcrypt.compare(password, admin.password_hash);
  if (!isMatch) {
    throw new AppError('არასწორი მეილი ან პაროლი!', 401);
  }

  const token = jwt.sign(
    { adminId: admin.id },
    process.env.JWT_SECRET,
    { expiresIn: '1d' }
  );

  return {
    token,
    admin: {
      id: admin.id,
      name: admin.name,
      email: admin.email,
    },
  };
}

module.exports = {
  registerAdmin,
  loginAdmin,
};