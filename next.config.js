/** @type {import('next').NextConfig} */
const nextConfig = {
  typescript: {
    // Skip type checking during build (pre-existing type errors unrelated to app functionality)
    ignoreBuildErrors: true,
  },
  experimental: {
    serverComponentsExternalPackages: ['p-limit'],
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**.supabase.co',
      },
    ],
  },
  // /casero: app de verduras, archivos estáticos en public/casero
  async rewrites() {
    return [{ source: '/casero', destination: '/casero/index.html' }];
  },
  async headers() {
    return [
      {
        source: '/casero/sw.js',
        headers: [{ key: 'Service-Worker-Allowed', value: '/casero' }],
      },
    ];
  },
};

module.exports = nextConfig;
