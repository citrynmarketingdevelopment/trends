import 'dotenv/config';
import { database } from '../src/server/db';
import { demoShop, seedTrialShop } from './trial-fixture';

try {
  await seedTrialShop(demoShop);
  await database().customerAccount.upsert({where:{id:'9b67a850-be07-4aa7-a7de-5057d130d98b'},update:{},
    create:{id:'9b67a850-be07-4aa7-a7de-5057d130d98b',verifiedPhone:'+16615550168',verifiedEmail:'tracker@example.test',
      phoneVerifiedAt:new Date(),emailVerifiedAt:new Date()}});
  console.log('Sample RO-2142 is available. Existing work is preserved. Run pnpm trial:codes for staff access.');
} finally { await database().$disconnect(); }
