/** @type {import('next').NextConfig} */
const nextConfig = {
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: "http://localhost:8000/api/:path*",
      },
    ];
  },
  // 代理超时设置：给 Claude 评分留足时间
  experimental: {
    proxyTimeout: 120000,
  },
};

module.exports = nextConfig;
