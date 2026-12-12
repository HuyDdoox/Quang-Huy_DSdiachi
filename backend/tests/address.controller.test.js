const { describe, it, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const Address = require('../models/address.model');
const controller = require('../controllers/address.controller');

const createMockRes = () => {
  const res = {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
  return res;
};

describe('Address Model Validation', () => {
  const validUserId = new mongoose.Types.ObjectId();

  it('accepts valid Vietnamese phone numbers (09x and +849x)', () => {
    const doc1 = new Address({
      userId: validUserId,
      fullName: 'Nguyen Van A',
      phone: '0912345678',
      detailAddress: '123 Le Loi, Quan 1, TP.HCM',
    });
    assert.equal(doc1.validateSync(), undefined);

    const doc2 = new Address({
      userId: validUserId,
      fullName: 'Tran Thi B',
      phone: '+84987654321',
      detailAddress: '45 Nguyen Hue, Quan 1, TP.HCM',
    });
    assert.equal(doc2.validateSync(), undefined);
  });

  it('rejects invalid phone numbers and missing required fields', () => {
    const badPhone = new Address({
      userId: validUserId,
      fullName: 'Nguyen Van A',
      phone: '0123456789',
      detailAddress: '123 Le Loi, Quan 1, TP.HCM',
    });
    const phoneErr = badPhone.validateSync();
    assert.ok(phoneErr && phoneErr.errors.phone);

    const missingFields = new Address({ phone: 'abc' });
    const missingErr = missingFields.validateSync();
    assert.ok(missingErr.errors.userId);
    assert.ok(missingErr.errors.fullName);
    assert.ok(missingErr.errors.detailAddress);
    assert.ok(missingErr.errors.phone);
  });
});

describe('Address Controller Business Rules', () => {
  const originalCountDocuments = Address.countDocuments;
  const originalUpdateMany = Address.updateMany;
  const originalCreate = Address.create;
  const originalFindOne = Address.findOne;
  const originalFindOneAndDelete = Address.findOneAndDelete;

  const userId = new mongoose.Types.ObjectId().toString();
  const addrId = new mongoose.Types.ObjectId().toString();

  afterEach(() => {
    Address.countDocuments = originalCountDocuments;
    Address.updateMany = originalUpdateMany;
    Address.create = originalCreate;
    Address.findOne = originalFindOne;
    Address.findOneAndDelete = originalFindOneAndDelete;
  });

  it('POST /api/addresses forces isDefault=true for the first address even if payload has isDefault=false', async () => {
    let createdInput = null;
    let updateManyCalled = false;

    Address.countDocuments = async () => 0;
    Address.updateMany = async () => {
      updateManyCalled = true;
    };
    Address.create = async (doc) => {
      createdInput = doc;
      return { _id: addrId, ...doc };
    };

    const req = {
      user: { id: userId },
      body: {
        fullName: 'Nguyen Van A',
        phone: '0912345678',
        detailAddress: '123 Le Loi, Q1',
        isDefault: false,
      },
    };
    const res = createMockRes();

    await controller.createAddress(req, res);

    assert.equal(res.statusCode, 201);
    assert.equal(createdInput.isDefault, true);
    assert.equal(updateManyCalled, false);
  });

  it('POST /api/addresses resets previous defaults when adding a new default address', async () => {
    let updateManyFilter = null;
    let updateManyDoc = null;

    Address.countDocuments = async () => 2;
    Address.updateMany = async (filter, update) => {
      updateManyFilter = filter;
      updateManyDoc = update;
    };
    Address.create = async (doc) => ({ _id: addrId, ...doc });

    const req = {
      user: { id: userId },
      body: {
        fullName: 'Nguyen Van B',
        phone: '0987654321',
        detailAddress: '456 Hai Ba Trung, Q1',
        isDefault: true,
      },
    };
    const res = createMockRes();

    await controller.createAddress(req, res);

    assert.equal(res.statusCode, 201);
    assert.deepEqual(updateManyFilter, { userId, isDefault: true });
    assert.deepEqual(updateManyDoc, { $set: { isDefault: false } });
    assert.equal(res.body.data.isDefault, true);
  });

  it('PUT /api/addresses/:id returns 400 for invalid ObjectId and 404 when not found', async () => {
    const resInvalid = createMockRes();
    await controller.updateAddress(
      { user: { id: userId }, params: { id: 'not-an-object-id' }, body: {} },
      resInvalid
    );
    assert.equal(resInvalid.statusCode, 400);

    Address.findOne = async () => null;
    const resNotFound = createMockRes();
    await controller.updateAddress(
      { user: { id: userId }, params: { id: addrId }, body: {} },
      resNotFound
    );
    assert.equal(resNotFound.statusCode, 404);
  });

  it('PUT /api/addresses/:id keeps isDefault=true when unchecking the sole address', async () => {
    const mockAddr = {
      _id: addrId,
      userId,
      fullName: 'Old Name',
      phone: '0912345678',
      detailAddress: 'Old Address 123',
      isDefault: true,
      async save() {
        return this;
      },
    };

    let findOneCalls = 0;
    Address.findOne = () => {
      findOneCalls += 1;
      if (findOneCalls === 1) {
        return Promise.resolve(mockAddr);
      }
      return {
        sort: async () => null,
      };
    };

    const req = {
      user: { id: userId },
      params: { id: addrId },
      body: { fullName: 'New Name', isDefault: false },
    };
    const res = createMockRes();

    await controller.updateAddress(req, res);

    assert.equal(res.statusCode, 200);
    assert.equal(mockAddr.fullName, 'New Name');
    assert.equal(mockAddr.isDefault, true);
  });

  it('PUT /api/addresses/:id promotes fallback address when unchecking default with another address present', async () => {
    const mockAddr = {
      _id: addrId,
      userId,
      fullName: 'Primary',
      phone: '0912345678',
      detailAddress: '123 Street A',
      isDefault: true,
      async save() {
        return this;
      },
    };
    let fallbackSaved = false;
    const fallbackAddr = {
      _id: new mongoose.Types.ObjectId().toString(),
      isDefault: false,
      async save() {
        fallbackSaved = true;
        return this;
      },
    };

    let findOneCalls = 0;
    Address.findOne = () => {
      findOneCalls += 1;
      if (findOneCalls === 1) {
        return Promise.resolve(mockAddr);
      }
      return {
        sort: async () => fallbackAddr,
      };
    };

    const req = {
      user: { id: userId },
      params: { id: addrId },
      body: { isDefault: false },
    };
    const res = createMockRes();

    await controller.updateAddress(req, res);

    assert.equal(res.statusCode, 200);
    assert.equal(mockAddr.isDefault, false);
    assert.equal(fallbackAddr.isDefault, true);
    assert.equal(fallbackSaved, true);
  });

  it('PATCH /api/addresses/:id/default resets others and sets target default=true', async () => {
    let updateManyCalled = false;
    let saved = false;
    const mockAddr = {
      _id: addrId,
      userId,
      isDefault: false,
      async save() {
        saved = true;
        return this;
      },
    };

    Address.findOne = async () => mockAddr;
    Address.updateMany = async (filter) => {
      updateManyCalled = true;
      assert.equal(filter.userId, userId);
      assert.deepEqual(filter._id, { $ne: addrId });
    };

    const res = createMockRes();
    await controller.setDefaultAddress(
      { user: { id: userId }, params: { id: addrId } },
      res
    );

    assert.equal(res.statusCode, 200);
    assert.equal(updateManyCalled, true);
    assert.equal(mockAddr.isDefault, true);
    assert.equal(saved, true);
  });

  it('DELETE /api/addresses/:id promotes latest remaining address when deleting default', async () => {
    let promotedSaved = false;
    const latestRemaining = {
      _id: new mongoose.Types.ObjectId().toString(),
      isDefault: false,
      async save() {
        promotedSaved = true;
        return this;
      },
    };

    Address.findOneAndDelete = async () => ({
      _id: addrId,
      userId,
      isDefault: true,
    });
    Address.findOne = () => ({
      sort: async () => latestRemaining,
    });

    const res = createMockRes();
    await controller.deleteAddress(
      { user: { id: userId }, params: { id: addrId } },
      res
    );

    assert.equal(res.statusCode, 200);
    assert.equal(latestRemaining.isDefault, true);
    assert.equal(promotedSaved, true);
  });
});
