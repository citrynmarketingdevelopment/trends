import 'dotenv/config';
import { database } from '../src/server/db';
import { issueTrialCode } from '../src/server/session';
import { demoShop } from './trial-fixture';

try {
  for (const id of ['ava', 'sam', 'luz']) {
    const person = await database().staff.findUniqueOrThrow({ where: { id: demoShop + '-' + id } });
    console.log(person.name + ': ' + await issueTrialCode(person.id));
  }
  console.log('Each code signs in once and expires in 30 minutes.');
} finally { await database().$disconnect(); }
