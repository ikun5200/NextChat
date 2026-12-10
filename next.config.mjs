/** @type {import('next').NextConfig} */
const nextConfig = {
  // This project is a pure static frontend. `next build` emits `out/`,
  // which can be hosted on any static file server.
  output: "export",
  images: {
    unoptimized: true,
  },
  // Original NextChat-style environment variables. They are used at build
  // time for Vercel/local builds; the Docker entrypoint also writes a
  // runtime config.js so the same variables can be changed without rebuild.
  env: {
    NEXT_PUBLIC_OPENAI_BASE_URL:
      process.env.OPENAI_BASE_URL ||
      process.env.NEXT_PUBLIC_OPENAI_BASE_URL ||
      "",
    NEXT_PUBLIC_OPENAI_API_KEY:
      process.env.OPENAI_API_KEY ||
      process.env.NEXT_PUBLIC_OPENAI_API_KEY ||
      "",
    NEXT_PUBLIC_PAGE_PASSWORD:
      process.env.CODE || process.env.NEXT_PUBLIC_PAGE_PASSWORD || "",
    NEXT_PUBLIC_DEFAULT_MODEL:
      process.env.DEFAULT_MODEL ||
      process.env.NEXT_PUBLIC_DEFAULT_MODEL ||
      "cn:deepseek-v4.1-flash",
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
