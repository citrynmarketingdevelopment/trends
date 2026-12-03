import createNextIntlPlugin from 'next-intl/plugin';

const withIntl = createNextIntlPlugin('./src/i18n/request.ts');
export default withIntl({ poweredByHeader: false, devIndicators: false, turbopack: { root: process.cwd() } });
