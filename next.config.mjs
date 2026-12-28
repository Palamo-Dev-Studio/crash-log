/** @type {import('next').NextConfig} */
const nextConfig = {
  // AGENTS.md is maintained by hand; keep `next dev` from writing to it.
  agentRules: false,
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "cdn.sanity.io",
      },
    ],
  },
};

export default nextConfig;
