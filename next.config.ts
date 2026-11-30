import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["mongoose"],
  // fonts + tree pictures read from disk by the Open Graph image routes
  outputFileTracingIncludes: { "/**/*": ["./src/assets/fonts/**", "./public/og/**"] },
};

export default nextConfig;
