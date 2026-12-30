/** @type {import('next').NextConfig} */
const nextConfig = {
  agentRules: false,
  experimental: {
    agentUpgrade: false,
  },
  // Enable SCSS
  sassOptions: {
    includePaths: ['./src/tokens'],
  },
};

export default nextConfig;

