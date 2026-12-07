import test from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { connectDB, pingDatabase } from '../db.js';

test('pingDatabase returns structured failure object when disconnected and no local/remote DB is reachable', async () => {
  const prevPrimary = process.env.MONGODB_URI;
  const prevLocal = process.env.LOCAL_MONGODB_URI;
  process.env.MONGODB_URI = '';
  process.env.LOCAL_MONGODB_URI = 'mongodb://127.0.0.1:27999/proxispeak_nonexistent_test';

  try {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
    const result = await pingDatabase();
    assert.equal(result.ok, false);
    assert.equal(typeof result.latencyMs, 'number');
    assert.ok(result.error && result.error.length > 0);
  } finally {
    process.env.MONGODB_URI = prevPrimary;
    process.env.LOCAL_MONGODB_URI = prevLocal;
  }
});

test('connectDB deduplicates concurrent connection attempts', async () => {
  const prevPrimary = process.env.MONGODB_URI;
  const prevLocal = process.env.LOCAL_MONGODB_URI;
  process.env.MONGODB_URI = '';
  process.env.LOCAL_MONGODB_URI = 'mongodb://127.0.0.1:27999/proxispeak_nonexistent_test';

  try {
    const p1 = connectDB();
    const p2 = connectDB();
    const settled = await Promise.allSettled([p1, p2]);
    assert.equal(settled[0].status, 'rejected');
    assert.equal(settled[1].status, 'rejected');
    assert.equal(settled[0].reason.message, settled[1].reason.message);
  } finally {
    process.env.MONGODB_URI = prevPrimary;
    process.env.LOCAL_MONGODB_URI = prevLocal;
  }
});
