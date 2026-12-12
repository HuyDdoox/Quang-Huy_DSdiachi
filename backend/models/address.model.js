const mongoose = require('mongoose');

const VN_PHONE_REGEX = /^(0|\+84)(3[2-9]|5[2689]|7[06-9]|8[1-9]|9[0-9])\d{7}$/;

const addressSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'userId là bắt buộc'],
      index: true,
    },
    fullName: {
      type: String,
      required: [true, 'Vui lòng nhập tên người nhận'],
      trim: true,
      minlength: [2, 'Tên người nhận phải có ít nhất 2 ký tự'],
      maxlength: [100, 'Tên người nhận không được vượt quá 100 ký tự'],
    },
    phone: {
      type: String,
      required: [true, 'Vui lòng nhập số điện thoại'],
      trim: true,
      validate: {
        validator: (value) => VN_PHONE_REGEX.test(value),
        message: 'Số điện thoại Việt Nam không hợp lệ (VD: 0912345678 hoặc +84912345678)',
      },
    },
    detailAddress: {
      type: String,
      required: [true, 'Vui lòng nhập địa chỉ chi tiết'],
      trim: true,
      minlength: [5, 'Địa chỉ chi tiết phải có ít nhất 5 ký tự'],
      maxlength: [300, 'Địa chỉ chi tiết không được vượt quá 300 ký tự'],
    },
    isDefault: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

addressSchema.index({ userId: 1, isDefault: -1, createdAt: -1 });

module.exports = mongoose.model('Address', addressSchema);
module.exports.VN_PHONE_REGEX = VN_PHONE_REGEX;
