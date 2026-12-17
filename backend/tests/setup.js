import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import { beforeAll, afterAll, afterEach } from 'vitest';

// Set before any application module is imported.
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-only-secret-do-not-use-in-production';
process.env.JWT_EXPIRES_IN = '1d';
process.env.CLIENT_URL = 'http://localhost:5173';

let mongod;

beforeAll(async () => {
  // A single-node replica set, so transactions (used by the approval flow) are exercised.
  mongod = await MongoMemoryServer.create({ instance: { storageEngine: 'wiredTiger' }, replSet: { count: 1 } });
  process.env.MONGODB_URI = mongod.getUri();
  await mongoose.connect(process.env.MONGODB_URI);
  await mongoose.syncIndexes?.();
  await Promise.all(Object.values(mongoose.models).map((model) => model.init()));
}, 180000);

afterEach(async () => {
  for (const collection of Object.values(mongoose.connection.collections)) {
    await collection.deleteMany({});
  }
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongod?.stop();
});
