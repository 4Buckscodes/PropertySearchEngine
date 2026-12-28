import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  serverExternalPackages: ["pdfkit", "@electric-sql/pglite", "pg", "sharp"],
  transpilePackages: [
    "@pse/shared-types",
    "@pse/shared-validation",
    "@pse/ai",
    "@pse/matching",
    "@pse/deduplication",
    "@pse/source-adapters",
    "@pse/billing",
    "@pse/listing-check",
  ],
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
