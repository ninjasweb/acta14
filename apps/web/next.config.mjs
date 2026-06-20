/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  transpilePackages: [
    "@vigia/db",
    "@vigia/schemas",
    "@vigia/crypto",
    "@vigia/evidence",
    "@vigia/llm",
    "@vigia/validators",
  ],
};

export default nextConfig;
