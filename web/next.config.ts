import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  // All styling uses styled-components: server-rendered, with readable class names.
  compiler: { styledComponents: true },
  experimental: {
    // Knowledge base uploads pass through a Server Action: the API takes files up to 10 MB.
    serverActions: { bodySizeLimit: "11mb" },
  },
  partialPrefetching: true,
};

export default nextConfig;
