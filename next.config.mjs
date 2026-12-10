/** @type {import('next').NextConfig} */
const nextConfig = {
  // This project is a pure static frontend. `next build` emits `out/`,
  // which can be hosted on any static file server.
  output: "export",
  images: {
    unoptimized: true,
  },
  webpack(config) {
    config.module.rules.push({
      test: /\.svg$/,
      use: ["@svgr/webpack"],
    });

    return config;
  },
  experimental: {
    forceSwcTransforms: true,
  },
};

export default nextConfig;
