import 'dotenv/config';
import { makeWorkerUtils } from 'graphile-worker';

const utils = await makeWorkerUtils({ connectionString: process.env.DIRECT_DATABASE_URL || process.env.DATABASE_URL });
try { await utils.migrate(); } finally { await utils.release(); }
