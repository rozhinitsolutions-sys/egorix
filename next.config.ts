import type { NextConfig } from "next";
import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin();

const nextConfig: NextConfig = {
  // The fonts of the pictures for messengers are read from disk.
  outputFileTracingIncludes: { "/card/**": ["./assets/fonts/*.woff"] },
  // Banner pictures are uploaded through a form; Vercel itself takes up to 4.5 MB.
  experimental: { serverActions: { bodySizeLimit: "4.4mb" } },
};

export default withNextIntl(nextConfig);
