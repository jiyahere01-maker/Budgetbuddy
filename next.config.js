/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,

  // Windows freeze fix ↓
  compiler: {
    // Keep this if you need logs
    removeConsole: false,
  },

  // Fix for router fetch issues
  experimental: {
    serverActions: {
      bodySizeLimit: '2mb',
    },
  },
};

module.exports = nextConfig;
