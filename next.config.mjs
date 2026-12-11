/** @type {import('next').NextConfig} */
const isVercel = !!process.env.VERCEL;

const nextConfig = {
  // Light backend: the Next.js server owns the API key, session auth and the
  // upstream proxy. Docker/self-hosting uses the standalone server bundle;
  // Vercel uses its own Next.js builder.
  ...(isVercel ? {} : { output: "standalone" }),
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
