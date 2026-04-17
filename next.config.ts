import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // 服务端外部包，不打包到 bundle
  serverExternalPackages: ['bitcoinjs-lib', 'bip32', 'bip39', 'tiny-secp256k1', 'ecpair'],
  
  // Turbopack 配置（Next.js 16 默认使用 Turbopack）
  turbopack: {},
};

export default nextConfig;
