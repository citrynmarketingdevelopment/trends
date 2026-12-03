import 'dotenv/config';
import { database } from '../src/server/db';
import { demoShop, seedTrialShop } from './trial-fixture';

try {
  await seedTrialShop(demoShop);
  console.log('Sample RO-2142 is available. Existing work is preserved. Run pnpm trial:codes for staff access.');
} finally { await database().$disconnect(); }
