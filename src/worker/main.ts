import 'dotenv/config';
import { run } from 'graphile-worker';
import { connectDatabase } from '../server/db';
import { publishAssignment } from './publish-assignment';

const connectionString = process.env.WORKER_DATABASE_URL || (['local', 'staging'].includes(process.env.APP_ENV ?? '')
  ? process.env.DIRECT_DATABASE_URL || process.env.DATABASE_URL : undefined);
const db = connectDatabase(connectionString);
const runner = await run({
  connectionString,
  concurrency: 2,
  taskList: {
    publish_assignment: async (payload: unknown) => {
      if (!payload || typeof payload !== 'object' || !('eventId' in payload) || typeof payload.eventId !== 'string') {
        throw new Error('Assignment job requires an event ID');
      }
      await publishAssignment(db, payload.eventId);
    },
  },
});
try { await runner.promise; } finally { await db.$disconnect(); }
