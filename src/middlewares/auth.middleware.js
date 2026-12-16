const jwt = require('jsonwebtoken');
const adminRepository = require('../repositories/admin.repository');

async function authenticate(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ message: 'ავტორიზაციის ტოკენი აუცილებელია!' });
    }

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const admin = await adminRepository.findById(decoded.adminId);
    if (!admin) {
      return res.status(401).json({ message: 'ადმინი ვერ მოიძებნა!' });
    }

    req.admin = admin;
    next();
  } catch (error) {
    return res.status(401).json({ message: 'არასწორი ან ვადაგასული ტოკენი!' });
  }
}

module.exports = authenticate;