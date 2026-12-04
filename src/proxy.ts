import { NextResponse, type NextRequest } from 'next/server';

export function proxy(request: NextRequest) {
  // The root layout reads this request's locale. Keep the device's saved staff preference intact.
  const locale = request.nextUrl.searchParams.get('lang') === 'es' ? 'es' : 'en';
  request.cookies.set('trends_locale', locale);
  return NextResponse.next({request: {headers: request.headers}});
}

export const config = {matcher: ['/tracker', '/tracker/invite']};
