import createMiddleware from 'next-intl/middleware';
import { routing } from './i18n/routing';

// Next.js 16 renamed the "middleware" file convention to "proxy".
export default createMiddleware(routing);

export const config = {
    // Internationalized pathnames, plus the news section without a language:
    // /news is the x-default address in hreflang and redirects to /{locale}/news.
    matcher: ['/', '/(ru|en|kk)/:path*', '/news/:path*']
};
