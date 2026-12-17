import './config/env.js';
import app from './app.js';
import { connectDB } from './config/db.js';

const PORT = process.env.PORT || 5000;

try {
  await connectDB();
  app.listen(PORT, () => {
    console.log(`ShareShelf API listening on port ${PORT} (${process.env.NODE_ENV || 'development'})`);
  });
} catch (error) {
  console.error('Failed to start ShareShelf API:', error.message);
  process.exit(1);
}
