import mongoose from 'mongoose';

/**
 * Runs `work(session)` inside a MongoDB transaction with automatic retry on
 * transient conflicts. Transactions require a replica set (MongoDB Atlas and
 * the in-memory test server both provide one). On a standalone local server
 * the work runs without a session, so the business rules still hold but
 * concurrent races are not fully serialized.
 */
export const runInTransaction = async (work) => {
  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(async () => {
      result = await work(session);
    });
    return result;
  } catch (err) {
    if (err.code === 20 || err.codeName === 'IllegalOperation') {
      return work(null);
    }
    throw err;
  } finally {
    await session.endSession();
  }
};
