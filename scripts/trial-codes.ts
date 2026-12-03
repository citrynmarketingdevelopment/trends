import 'dotenv/config';
import { database } from '../src/server/db';
import { issueTrialCode } from '../src/server/session';
import { demoShop } from './trial-fixture';

try {
  const ids = process.argv.slice(2);
  const people = await database().staff.findMany({ where: {
    shopId: demoShop, enabled: true, enrollment: null, ...(ids.length ? { id: { in: ids } } : {}),
  }, orderBy: { name: 'asc' } });
  for (const person of people) {
    console.log(person.name + ': ' + await issueTrialCode(person.id));
  }
  console.log('Each code signs in once and expires in 30 minutes.');
} finally { await database().$disconnect(); }
