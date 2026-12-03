import 'dotenv/config';
import { readFile } from 'node:fs/promises';
import pg from 'pg';

const web = process.env.WEB_DATABASE_ROLE;
const worker = process.env.WORKER_DATABASE_ROLE;
if (web || worker || process.env.APP_ENV === 'production') {
  if (!web || !worker || web === worker) throw new Error('Set distinct web and worker database roles');
  const client = new pg.Client({ connectionString: process.env.DIRECT_DATABASE_URL });
  try {
    await client.connect();
    const roles = await client.query(
      'SELECT rolname FROM pg_roles WHERE rolname = ANY($1) AND rolcanlogin AND NOT (rolsuper OR rolcreaterole OR rolcreatedb OR rolbypassrls) AND rolname <> current_user',
      [[web, worker]],
    );
    if (roles.rowCount !== 2) throw new Error('Expected two restricted runtime logins separate from the migration owner');
    const sql = await readFile(new URL('./runtime-grants.sql', import.meta.url), 'utf8');
    await client.query(sql.replace(/:"(web|worker)_role"/g, (_, name) => pg.escapeIdentifier(name === 'web' ? web : worker)));
  } finally {
    await client.end();
  }
}
