import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // Static brand assets are bundled from /public; no remote image domains needed at MVP.
    unoptimized: false,
  },
};

export default nextConfig;
