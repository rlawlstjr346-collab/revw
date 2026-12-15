/** @type {import('next').NextConfig} */
const nextConfig = {
  images: { unoptimized: true },
  outputFileTracingIncludes: { "/**": ["./src/data/**/*"] },
};

export default nextConfig;
