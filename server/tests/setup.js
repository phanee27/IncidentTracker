// Runs before each test file: connects Mongoose to the in-memory MongoDB
// started in globalSetup.js and wipes the data between tests.
const mongoose = require('mongoose');

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret';
process.env.JWT_EXPIRES_IN = '1h';

beforeAll(async () => {
  // Each test file gets its own database so files never share data.
  const dbName = `test_${Date.now()}_${Math.floor(Math.random() * 1e6)}`;
  await mongoose.connect(process.env.TEST_MONGO_URI, { dbName });
});

afterEach(async () => {
  const collections = Object.values(mongoose.connection.collections);
  await Promise.all(collections.map((collection) => collection.deleteMany({})));
});

afterAll(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});
