import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    setupFiles: ['tests/setup.js'],
    testTimeout: 30000,
    hookTimeout: 180000,
    // Tests share one in-memory replica set; run files sequentially.
    fileParallelism: false,
  },
});
