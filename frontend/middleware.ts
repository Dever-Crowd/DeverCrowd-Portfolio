import createMiddleware from 'next-intl/middleware';

export default createMiddleware({
  // A list of all locales that are supported
  locales: ['en', 'ar'],

  // Used when no locale matches
  defaultLocale: 'en'
});

export const config = {
  // Match internationalized pathnames and neutral auth entry paths
  matcher: ['/', '/login', '/forgot-password', '/reset-password', '/(ar|en)/:path*']
};
