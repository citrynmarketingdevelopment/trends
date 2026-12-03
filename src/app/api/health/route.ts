import { database } from '../../../server/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    await database().$queryRaw`SELECT 1 AS healthy`;
    return Response.json({ status: 'ok' }, { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    return Response.json({ status: 'unavailable' }, { status: 503, headers: { 'Cache-Control': 'no-store' } });
  }
}
