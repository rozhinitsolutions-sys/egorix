import type { NextConfig } from "next";
import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin();

const nextConfig: NextConfig = {
  // Banner pictures are uploaded through a form; Vercel itself takes up to 4.5 MB.
  experimental: { serverActions: { bodySizeLimit: "4.4mb" } },
};

export default withNextIntl(nextConfig);
