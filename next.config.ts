import type { NextConfig } from "next";
import path from "path";

const nextConfig: NextConfig = {
  // Salida autocontenida para despliegue en contenedores (Docker)
  output: "standalone",
  experimental: {
    optimizePackageImports: ['@react-three/fiber', '@react-three/drei', 'three'],
  },
  transpilePackages: [
    'tone',
    'standardized-audio-context',
    'three',
    '@react-three/fiber',
    '@react-three/drei',
    '@react-three/xr',
  ],
  webpack: (config) => {
    config.resolve = config.resolve || {};
    config.resolve.alias = {
      ...(config.resolve.alias || {}),
      three: path.resolve(process.cwd(), 'node_modules/three'),
    };
    return config;
  },
  compiler: {
    removeConsole: process.env.NODE_ENV === 'production',
  },
  // Configuración para evitar problemas de hidratación
  reactStrictMode: true,
  eslint: {
    ignoreDuringBuilds: true,
  },
  // Configuración de assets
  assetPrefix: process.env.NODE_ENV === 'production' ? '' : '',
  // Configuración para manejar errores 404
  trailingSlash: false,
  // Prueba de concepto estática (public/concepto/escultura)
  async redirects() {
    return [
      { source: '/escultura', destination: '/concepto/escultura/index.html', permanent: false },
      { source: '/taller', destination: '/concepto/escultura/taller.html', permanent: false },
    ];
  },
  // Configuración de headers
  async headers() {
    return [
      {
        source: '/favicon.svg',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
    ];
  },
};

export default nextConfig;
