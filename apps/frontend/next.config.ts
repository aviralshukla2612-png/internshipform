import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  transpilePackages: ["@recruitment/shared"],
  async rewrites() {
    const backendOrigin =
      process.env.BACKEND_ORIGIN ||
      process.env.INTERNAL_API_URL?.replace(/\/api\/v1\/?$/, "") ||
      "http://127.0.0.1:4000";
    return [
      {
        source: "/api/v1/:path*",
        destination: `${backendOrigin}/api/v1/:path*`,
      },
      {
        source: "/api/backend/:path*",
        destination: `${backendOrigin}/api/v1/:path*`,
      },
    ];
  },
};

export default nextConfig;
