import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  // The public website (src/app/(site)) uses styled-components: server-rendered, readable class names.
  compiler: { styledComponents: true },
  experimental: {
    // Knowledge base uploads pass through a Server Action: the API takes files up to 10 MB.
    serverActions: { bodySizeLimit: "11mb" },
  },
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
