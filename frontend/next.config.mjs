/** @type {import('next').NextConfig} */
const backendPort = process.env.BACKEND_PORT || (process.env.NODE_ENV === 'production' ? '5001' : '5000');

const nextConfig = {
  reactStrictMode: true,
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
      },
      {
        protocol: 'https',
        hostname: 'upload.wikimedia.org',
      },
      {
        protocol: 'https',
        hostname: 'commons.wikimedia.org',
      },
    ],
  },
  async rewrites() {
    // On Vercel, vercel.json routes /api/* directly to the serverless Express bridge (/api/index.js)
    if (process.env.VERCEL) {
      return [];
    }
    return [
      {
        source: '/api/:path*',
        destination: `http://127.0.0.1:${backendPort}/api/:path*`,
      },
    ];
  },
};

export default nextConfig;
