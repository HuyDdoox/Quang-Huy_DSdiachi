const mongoose = require('mongoose');
const Address = require('../models/address.model');

const getUserIdFromRequest = (req) => req.user?.id || req.user?._id;

const handleControllerError = (res, error, fallbackMessage) => {
  if (error.name === 'ValidationError') {
    const messages = Object.values(error.errors).map((err) => err.message);
    return res.status(400).json({
      success: false,
      message: messages[0] || 'Dữ liệu không hợp lệ',
      errors: messages,
    });
  }

  return res.status(500).json({
    success: false,
    message: fallbackMessage,
    error: error.message,
  });
};

/**
 * [GET] /api/addresses
 * Lấy danh sách địa chỉ của user hiện tại (sắp xếp isDefault: true lên đầu)
 */
exports.getAddresses = async (req, res) => {
  try {
    const userId = getUserIdFromRequest(req);
    const addresses = await Address.find({ userId }).sort({
      isDefault: -1,
      createdAt: -1,
    });

    return res.status(200).json({
      success: true,
      message: 'Lấy danh sách địa chỉ thành công',
      data: addresses,
    });
  } catch (error) {
    return handleControllerError(res, error, 'Lỗi khi lấy danh sách địa chỉ');
  }
};

/**
 * [POST] /api/addresses
 * Thêm địa chỉ mới. Nếu là địa chỉ đầu tiên hoặc isDefault: true -> reset địa chỉ cũ về false.
 */
exports.createAddress = async (req, res) => {
  try {
    const userId = getUserIdFromRequest(req);
    const { fullName, phone, detailAddress, isDefault } = req.body;

    const existingCount = await Address.countDocuments({ userId });
    const shouldBeDefault = existingCount === 0 || Boolean(isDefault);

    if (shouldBeDefault && existingCount > 0) {
      await Address.updateMany(
        { userId, isDefault: true },
        { $set: { isDefault: false } }
      );
    }

    const newAddress = await Address.create({
      userId,
      fullName,
      phone,
      detailAddress,
      isDefault: shouldBeDefault,
    });

    return res.status(201).json({
      success: true,
      message: 'Thêm địa chỉ mới thành công',
      data: newAddress,
    });
  } catch (error) {
    return handleControllerError(res, error, 'Lỗi khi thêm địa chỉ mới');
  }
};

/**
 * [PUT] /api/addresses/:id
 * Cập nhật thông tin địa chỉ và đảm bảo luôn có đúng 1 địa chỉ mặc định.
 */
exports.updateAddress = async (req, res) => {
  try {
    const userId = getUserIdFromRequest(req);
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'ID địa chỉ không hợp lệ',
      });
    }

    const address = await Address.findOne({ _id: id, userId });
    if (!address) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy địa chỉ',
      });
    }

    const { fullName, phone, detailAddress, isDefault } = req.body;

    if (fullName !== undefined) address.fullName = fullName;
    if (phone !== undefined) address.phone = phone;
    if (detailAddress !== undefined) address.detailAddress = detailAddress;

    if (isDefault === true) {
      await Address.updateMany(
        { userId, _id: { $ne: id }, isDefault: true },
        { $set: { isDefault: false } }
      );
      address.isDefault = true;
    } else if (isDefault === false && address.isDefault === true) {
      const fallbackAddress = await Address.findOne({
        userId,
        _id: { $ne: id },
      }).sort({ createdAt: -1 });

      if (fallbackAddress) {
        fallbackAddress.isDefault = true;
        await fallbackAddress.save();
        address.isDefault = false;
      } else {
        address.isDefault = true;
      }
    }

    const updatedAddress = await address.save();

    return res.status(200).json({
      success: true,
      message: 'Cập nhật địa chỉ thành công',
      data: updatedAddress,
    });
  } catch (error) {
    return handleControllerError(res, error, 'Lỗi khi cập nhật địa chỉ');
  }
};

/**
 * [PATCH] /api/addresses/:id/default
 * Thiết lập nhanh một địa chỉ làm mặc định.
 */
exports.setDefaultAddress = async (req, res) => {
  try {
    const userId = getUserIdFromRequest(req);
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'ID địa chỉ không hợp lệ',
      });
    }

    const address = await Address.findOne({ _id: id, userId });
    if (!address) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy địa chỉ',
      });
    }

    await Address.updateMany(
      { userId, _id: { $ne: id }, isDefault: true },
      { $set: { isDefault: false } }
    );

    address.isDefault = true;
    await address.save();

    return res.status(200).json({
      success: true,
      message: 'Đã thiết lập địa chỉ mặc định',
      data: address,
    });
  } catch (error) {
    return handleControllerError(res, error, 'Lỗi khi thiết lập địa chỉ mặc định');
  }
};

/**
 * [DELETE] /api/addresses/:id
 * Xóa địa chỉ. Nếu xóa địa chỉ mặc định mà còn địa chỉ khác -> tự chọn địa chỉ mới nhất làm mặc định.
 */
exports.deleteAddress = async (req, res) => {
  try {
    const userId = getUserIdFromRequest(req);
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'ID địa chỉ không hợp lệ',
      });
    }

    const deletedAddress = await Address.findOneAndDelete({ _id: id, userId });
    if (!deletedAddress) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy địa chỉ',
      });
    }

    if (deletedAddress.isDefault) {
      const latestRemaining = await Address.findOne({ userId }).sort({
        createdAt: -1,
      });
      if (latestRemaining) {
        latestRemaining.isDefault = true;
        await latestRemaining.save();
      }
    }

    return res.status(200).json({
      success: true,
      message: 'Xóa địa chỉ thành công',
      data: deletedAddress,
    });
  } catch (error) {
    return handleControllerError(res, error, 'Lỗi khi xóa địa chỉ');
  }
};
