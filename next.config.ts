import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Les fichiers de contenu (bible, règles) sont lus côté serveur au moment de la requête.
  outputFileTracingIncludes: {
    "/**": ["./content/**/*"],
  },
  // Autorise l'ouverture du serveur de dev depuis un téléphone du même réseau Wi-Fi
  // (sinon Next.js bloque certaines ressources de dev venant d'une autre origine).
  allowedDevOrigins: ["192.168.*.*", "10.*.*.*", "172.16.*.*", "*.local"],
};

export default nextConfig;
