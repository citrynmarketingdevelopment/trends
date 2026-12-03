import { cookies } from 'next/headers';
import { getRequestConfig } from 'next-intl/server';
import en from './en.json';
import es from './es.json';

export default getRequestConfig(async () => {
  const locale = (await cookies()).get('trends_locale')?.value === 'es' ? 'es' : 'en';
  return { locale, messages: locale === 'es' ? es : en };
});
