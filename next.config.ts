import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  outputFileTracingIncludes: {
    "/api/og/[mint]": ["./public/coingecko-logo.png"],
    "/api/og/wallet/[address]": ["./public/coingecko-logo.png"],
    "/api/og/agent": ["./public/coingecko-logo.png"],
  },
};

export default nextConfig;
