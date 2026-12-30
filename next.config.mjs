/** @type {import('next').NextConfig} */
const isCloudflareTarget = Boolean(
  process.env.CLOUDFLARE_WORKERS || process.env.CF_PAGES || process.env.OPEN_NEXT_BUILD
);

const nextConfig = {
  compress: true,
  images: {
    unoptimized: isCloudflareTarget,
    formats: ['image/avif', 'image/webp'],
    minimumCacheTTL: 31536000,
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**',
      },
    ],
  },
  experimental: {
    serverComponentsExternalPackages: [
      'web-push',
      '@prisma/client',
      '@prisma/client/wasm',
      '@prisma/adapter-d1',
      '@prisma/adapter-pg',
      'pg',
    ],
    outputFileTracingIncludes: {
      '/**': [
        './prisma/schema.prisma',
        './prisma/schema.d1.prisma',
        './node_modules/.prisma/client/wasm.js',
        './node_modules/.prisma/client/wasm-worker-loader.mjs',
        './node_modules/.prisma/client/query_engine_bg.js',
        './node_modules/.prisma/client/query_engine_bg.wasm',
      ],
    },
    serverActions: {
      allowedOrigins: ['localhost:3000'],
    },
  },
};

export default nextConfig;
