import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Lora } from "next/font/google";
import { EnTete } from "@/components/EnTete";
import { FournisseurReglages, SCRIPT_REGLAGES } from "@/components/Reglages";
import "./globals.css";

// Polices : Cormorant Garamond pour les titres, Lora pour le texte.
const policeTitre = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--police-titre",
  display: "swap",
});

const policeTexte = Lora({
  subsets: ["latin"],
  style: ["normal", "italic"],
  variable: "--police-texte",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Les Soirs de Mayfair",
  description: "Histoires du soir dans l'univers de Delio Kwedi Bilog.",
  appleWebApp: { capable: true, title: "Mayfair", statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#120809",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="fr"
      data-theme="sombre"
      data-taille="2"
      className={`${policeTitre.variable} ${policeTexte.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: SCRIPT_REGLAGES }} />
      </head>
      <body className="antialiased">
        <FournisseurReglages>
          <EnTete />
          <main className="mx-auto w-full max-w-3xl px-5 pb-[max(4rem,env(safe-area-inset-bottom))] pt-6">
            {children}
          </main>
        </FournisseurReglages>
      </body>
    </html>
  );
}
