/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    outputFileTracingIncludes: {
      '/api/**/*': ['./public/pcaps/**/*'],
    },
  },
};

module.exports = nextConfig;
