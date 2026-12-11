// Runs once before all test files (outside the Jest sandbox):
// starts a throwaway in-memory MongoDB so tests never touch Atlas.
const { MongoMemoryServer } = require('mongodb-memory-server');

module.exports = async () => {
  const mongoServer = await MongoMemoryServer.create();
  globalThis.__MONGO_SERVER__ = mongoServer;
  process.env.TEST_MONGO_URI = mongoServer.getUri();
};
