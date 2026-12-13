"use client";

/**
 * Petits éléments d'interface réutilisés : message d'erreur, boutons, barre de progression de lecture.
 */
import Link from "next/link";
import { useEffect, useState } from "react";
import type { ErreurLisible } from "@/lib/types";

export function MessageErreur({ erreur, children }: { erreur: ErreurLisible; children?: React.ReactNode }) {
  return (
    <div role="alert" className="apparition rounded-2xl border border-rouge-vif/60 bg-rouge/15 p-4 text-[0.95rem] leading-relaxed">
      <p className="mb-1 font-titre text-xl font-semibold text-texte">{erreur.titre}</p>
      <p className="text-texte-doux">{erreur.message}</p>
      {children && <div className="mt-3 flex flex-wrap gap-2">{children}</div>}
    </div>
  );
}

const BASE_BOUTON =
  "inline-flex items-center justify-center gap-2 rounded-full px-5 py-2.5 text-[0.95rem] transition-all disabled:cursor-not-allowed disabled:opacity-40";

export const STYLES_BOUTON = {
  principal: `${BASE_BOUTON} bg-or text-fond font-semibold hover:bg-or-pale active:scale-[0.98]`,
  secondaire: `${BASE_BOUTON} border border-bordure text-texte hover:border-or hover:text-or`,
  danger: `${BASE_BOUTON} border border-bordure text-texte-doux hover:border-rouge-vif hover:text-rouge-vif`,
};

export function LienBouton({
  href,
  variante = "secondaire",
  children,
}: {
  href: string;
  variante?: keyof typeof STYLES_BOUTON;
  children: React.ReactNode;
}) {
  return (
    <Link href={href} className={STYLES_BOUTON[variante]}>
      {children}
    </Link>
  );
}

/** Fine barre dorée en haut de l'écran qui montre l'avancement de la lecture. */
export function BarreLecture() {
  const [progression, setProgression] = useState(0);
  useEffect(() => {
    const maj = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setProgression(max > 0 ? Math.min(1, window.scrollY / max) : 0);
    };
    maj();
    window.addEventListener("scroll", maj, { passive: true });
    window.addEventListener("resize", maj);
    return () => {
      window.removeEventListener("scroll", maj);
      window.removeEventListener("resize", maj);
    };
  }, []);
  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-40 h-[2px]" aria-hidden>
      <div className="h-full origin-left bg-or transition-transform duration-150" style={{ transform: `scaleX(${progression})` }} />
    </div>
  );
}

/** Nom lisible du modèle utilisé. */
export function nomModele(modele?: string) {
  if (!modele) return "";
  if (modele.includes("opus")) return "Claude Opus";
  if (modele.includes("sonnet")) return "Claude Sonnet";
  if (modele.includes("haiku")) return "Claude Haiku";
  if (modele.includes("fable")) return "Claude Fable";
  return modele;
}

export function formaterDate(iso: string) {
  return new Date(iso).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
}
