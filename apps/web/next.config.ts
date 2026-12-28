import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  serverExternalPackages: ["pdfkit"],
  transpilePackages: [
    "@pse/shared-types",
    "@pse/shared-validation",
    "@pse/ai",
    "@pse/matching",
    "@pse/deduplication",
    "@pse/source-adapters",
    "@pse/billing",
  ],
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
