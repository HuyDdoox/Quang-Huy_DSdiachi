const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const User = require('../models/user.model');

const authMiddleware = async (req, res, next) => {
  const authHeader = req.headers.authorization || '';

  // 1. Ưu tiên xác thực JWT nếu có gửi Bearer Token
  if (authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    if (token && process.env.JWT_SECRET) {
      try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        req.user = {
          id: decoded.id,
          email: decoded.email,
        };
        return next();
      } catch (_err) {
        return res.status(401).json({
          success: false,
          message: 'Token không hợp lệ hoặc đã hết hạn',
        });
      }
    }
  }

  // 2. Nhận userId tường minh qua query (?userId=...), header (x-user-id), hoặc body (userId)
  const explicitUserId =
    req.query?.userId || req.headers['x-user-id'] || req.body?.userId;

  if (explicitUserId !== undefined && explicitUserId !== '') {
    const trimmedId = String(explicitUserId).trim();
    if (!mongoose.Types.ObjectId.isValid(trimmedId)) {
      return res.status(400).json({
        success: false,
        message: 'userId không hợp lệ',
      });
    }
    req.user = { id: trimmedId };
    return next();
  }

  // 3. Fallback về DEFAULT_USER_ID trong .env hoặc user đầu tiên trong DB
  try {
    const defaultUserId = process.env.DEFAULT_USER_ID;
    if (defaultUserId && mongoose.Types.ObjectId.isValid(defaultUserId)) {
      req.user = { id: defaultUserId };
      return next();
    }

    const fallbackUser = await User.findOne().sort({ createdAt: 1 }).select('_id email');
    if (fallbackUser) {
      req.user = {
        id: fallbackUser._id.toString(),
        email: fallbackUser.email,
      };
      return next();
    }

    return res.status(401).json({
      success: false,
      message: 'Chưa có người dùng nào trong cơ sở dữ liệu',
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Lỗi xác định tài khoản người dùng',
      error: error.message,
    });
  }
};

module.exports = authMiddleware;
