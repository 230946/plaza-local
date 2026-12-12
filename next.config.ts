import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    serverActions: { bodySizeLimit: "8mb" },
  },
  // En el servidor (máquina pequeña) no se revisan tipos al compilar: tarda y gasta mucha memoria.
  // La revisión se hace en el PC antes de publicar (npm run typecheck, ver publicar.ps1).
  typescript: { ignoreBuildErrors: process.env.PLAZA_SERVIDOR === "1" },
  eslint: { ignoreDuringBuilds: true },
};

export default nextConfig;
