import createMiddleware from 'next-intl/middleware';
import { NextResponse, type NextRequest } from 'next/server';
import { routing } from './i18n/routing';
import { movedPage } from './lib/news/paging';

const withLanguage = createMiddleware(routing);

// Next.js 16 renamed the "middleware" file convention to "proxy".
export default function proxy(request: NextRequest) {
    const moved = movedPage(request.url);
    return moved ? NextResponse.redirect(moved, 308) : withLanguage(request);
}

export const config = {
    // Internationalized pathnames, plus the news section without a language:
    // /news is the x-default address in hreflang and redirects to /{locale}/news.
    matcher: ['/', '/(ru|en|kk)/:path*', '/news/:path*']
};
