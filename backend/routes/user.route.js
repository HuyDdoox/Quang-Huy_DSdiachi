const express = require('express');
const router = express.Router();
const User = require('../models/user.model');

/**
 * [GET] /api/users
 * Lấy danh sách tài khoản người dùng (không trả về password) cho box chọn tài khoản ở Frontend
 */
router.get('/', async (_req, res) => {
  try {
    const users = await User.find({}, '_id fullName email createdAt').sort({
      createdAt: 1,
    });

    return res.status(200).json({
      success: true,
      message: 'Lấy danh sách tài khoản thành công',
      data: users,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Lỗi khi lấy danh sách tài khoản',
      error: error.message,
    });
  }
});

module.exports = router;
