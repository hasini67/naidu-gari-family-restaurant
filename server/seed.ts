import 'dotenv/config';
import { initializeDatabaseAndSeed } from './db/init.js';

initializeDatabaseAndSeed()
  .then(() => {
    console.log('Database initialized and seeded successfully.');
    process.exit(0);
  })
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  });
