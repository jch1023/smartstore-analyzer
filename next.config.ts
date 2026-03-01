import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Allow external images from Naver CDN
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: '*.naver.net' },
      { protocol: 'https', hostname: '*.pstatic.net' },
      { protocol: 'https', hostname: '*.naver.com' },
    ],
  },
  // Empty turbopack config to silence the warning
  turbopack: {},
  // Webpack config for Puppeteer compatibility (used in production builds)
  webpack: (config, { isServer }) => {
    if (isServer) {
      config.externals = [...(config.externals || []), 'puppeteer', 'puppeteer-core', '@sparticuz/chromium'];
    }
    return config;
  },
  // Server-side config
  serverExternalPackages: ['puppeteer', 'puppeteer-core', '@sparticuz/chromium'],
  experimental: {
    serverActions: {
      bodySizeLimit: '10mb',
    },
  },
};

export default nextConfig;
