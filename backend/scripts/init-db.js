require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('../models/user.model');
const Address = require('../models/address.model');

const initDatabase = async () => {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.error('Missing MONGODB_URI in backend/.env');
    process.exit(1);
  }

  try {
    const conn = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 15000,
      connectTimeoutMS: 15000,
    });

    const dbName = conn.connection.name;
    console.log(`Connected to MongoDB Atlas DB: ${dbName}`);

    // Non-destructive: ensure collections & schema indexes exist
    await User.createCollection();
    await Address.createCollection();
    await User.createIndexes();
    await Address.createIndexes();

    const userCount = await User.countDocuments();
    const addrCount = await Address.countDocuments();

    if (userCount === 0 && addrCount === 0) {
      const hashedPassword = await bcrypt.hash('123456', 10);
      const demoUser = await User.create({
        fullName: 'Nguyễn Văn Demo',
        email: 'demo@example.com',
        password: hashedPassword,
      });

      await Address.insertMany([
        {
          userId: demoUser._id,
          fullName: 'Nguyễn Văn A',
          phone: '0912345678',
          detailAddress: '123 Lê Lợi, Phường Bến Nghé, Quận 1, TP. Hồ Chí Minh',
          isDefault: true,
        },
        {
          userId: demoUser._id,
          fullName: 'Trần Thị B',
          phone: '0987654321',
          detailAddress: '45 Nguyễn Huệ, Phường Bến Nghé, Quận 1, TP. Hồ Chí Minh',
          isDefault: false,
        },
      ]);

      console.log('Seeded initial demo user (demo@example.com) and 2 sample addresses.');
    } else {
      console.log(
        `Existing data detected (users=${userCount}, addresses=${addrCount}). Skipped seeding to preserve existing records.`
      );
    }

    const collections = await conn.connection.db.listCollections().toArray();
    const userIndexes = await conn.connection.db.collection('users').indexes();
    const addressIndexes = await conn.connection.db.collection('addresses').indexes();
    const finalUsers = await User.countDocuments();
    const finalAddresses = await Address.countDocuments();

    console.log('--- VERIFICATION SUMMARY ---');
    console.log('DB_NAME:', dbName);
    console.log('COLLECTIONS:', JSON.stringify(collections.map((c) => c.name).sort()));
    console.log('USERS_INDEXES:', JSON.stringify(userIndexes.map((i) => i.name)));
    console.log('ADDRESSES_INDEXES:', JSON.stringify(addressIndexes.map((i) => i.name)));
    console.log('USERS_COUNT:', finalUsers);
    console.log('ADDRESSES_COUNT:', finalAddresses);
  } finally {
    await mongoose.connection.close();
  }
};

initDatabase().catch((err) => {
  console.error('Database initialization failed:', err.message);
  process.exit(1);
});
