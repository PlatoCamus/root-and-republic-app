import type { NextConfig } from "next";
import { GUIDES_LEGACY_PATH, GUIDES_REDIRECT_PATH } from "./lib/nav";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  distDir: process.env.NEXT_DIST_DIR || ".next",
  async redirects() {
    return [
      {
        source: GUIDES_LEGACY_PATH,
        destination: GUIDES_REDIRECT_PATH,
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
