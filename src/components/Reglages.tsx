"use client";

/**
 * Réglages de lecture : taille du texte, thème sombre / sépia, afficher ou masquer les images.
 * Ils sont gardés dans le navigateur (localStorage) et posés sur <html> sous forme d'attributs.
 */
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";

export type Theme = "sombre" | "sepia";

interface ReglagesLecture {
  taille: number; // 0 à 4
  theme: Theme;
  images: boolean;
}

const PAR_DEFAUT: ReglagesLecture = { taille: 2, theme: "sombre", images: true };
const CLE = "soirs-mayfair:reglages";

interface ContexteReglages extends ReglagesLecture {
  modifier: (changement: Partial<ReglagesLecture>) => void;
}

const Contexte = createContext<ContexteReglages>({ ...PAR_DEFAUT, modifier: () => {} });

export function useReglages() {
  return useContext(Contexte);
}

/** Script injecté dans <head> : applique les réglages AVANT l'affichage (pas de flash de thème). */
export const SCRIPT_REGLAGES = `(function(){try{var r=JSON.parse(localStorage.getItem("${CLE}")||"{}");var h=document.documentElement;if(r.theme)h.dataset.theme=r.theme;if(typeof r.taille==="number")h.dataset.taille=String(r.taille);if(r.images===false)h.dataset.images="non";}catch(e){}})();`;

export function FournisseurReglages({ children }: { children: React.ReactNode }) {
  const [reglages, setReglages] = useState<ReglagesLecture>(PAR_DEFAUT);
  const charge = useRef(false);

  // Lecture des réglages enregistrés (après le premier rendu, pour éviter les écarts serveur/navigateur).
  useEffect(() => {
    try {
      const enregistres = JSON.parse(localStorage.getItem(CLE) || "{}");
      setReglages({ ...PAR_DEFAUT, ...enregistres });
    } catch {
      /* réglages illisibles : on garde les valeurs par défaut */
    }
    charge.current = true;
  }, []);

  // Application sur <html> + sauvegarde.
  useEffect(() => {
    const html = document.documentElement;
    html.dataset.theme = reglages.theme;
    html.dataset.taille = String(reglages.taille);
    html.dataset.images = reglages.images ? "oui" : "non";
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute("content", reglages.theme === "sepia" ? "#f4ead7" : "#120809");
    if (charge.current) localStorage.setItem(CLE, JSON.stringify(reglages));
  }, [reglages]);

  const modifier = useCallback((changement: Partial<ReglagesLecture>) => {
    setReglages((r) => ({ ...r, ...changement }));
  }, []);

  return <Contexte.Provider value={{ ...reglages, modifier }}>{children}</Contexte.Provider>;
}

/** Bouton « Aa » + petit panneau de réglages. */
export function BoutonReglages() {
  const { taille, theme, images, modifier } = useReglages();
  const [ouvert, setOuvert] = useState(false);
  const panneau = useRef<HTMLDivElement>(null);

  // Fermeture en touchant ailleurs.
  useEffect(() => {
    if (!ouvert) return;
    const fermer = (e: PointerEvent) => {
      if (panneau.current && !panneau.current.contains(e.target as Node)) setOuvert(false);
    };
    document.addEventListener("pointerdown", fermer);
    return () => document.removeEventListener("pointerdown", fermer);
  }, [ouvert]);

  const bouton =
    "flex-1 rounded-lg border border-bordure px-3 py-2 text-sm transition-colors aria-pressed:border-or aria-pressed:text-or";

  return (
    <div className="relative" ref={panneau}>
      <button
        type="button"
        onClick={() => setOuvert((o) => !o)}
        aria-expanded={ouvert}
        aria-label="Réglages de lecture"
        className="flex h-10 w-10 items-center justify-center rounded-full border border-bordure font-titre text-lg text-texte-doux transition-colors hover:border-or hover:text-or"
      >
        Aa
      </button>

      {ouvert && (
        <div className="apparition absolute right-0 top-12 z-50 w-72 rounded-2xl border border-bordure bg-surface p-4 shadow-2xl shadow-black/40">
          <p className="petites-caps mb-2 font-titre text-sm text-or">Taille du texte</p>
          <div className="mb-4 flex items-center gap-2">
            <button
              type="button"
              className={bouton}
              onClick={() => modifier({ taille: Math.max(0, taille - 1) })}
              disabled={taille === 0}
              aria-label="Texte plus petit"
            >
              A−
            </button>
            <span className="w-10 text-center text-sm text-texte-doux">{taille + 1}/5</span>
            <button
              type="button"
              className={bouton}
              onClick={() => modifier({ taille: Math.min(4, taille + 1) })}
              disabled={taille === 4}
              aria-label="Texte plus grand"
            >
              A+
            </button>
          </div>

          <p className="petites-caps mb-2 font-titre text-sm text-or">Thème</p>
          <div className="mb-4 flex gap-2">
            <button type="button" className={bouton} aria-pressed={theme === "sombre"} onClick={() => modifier({ theme: "sombre" })}>
              Sombre
            </button>
            <button type="button" className={bouton} aria-pressed={theme === "sepia"} onClick={() => modifier({ theme: "sepia" })}>
              Sépia
            </button>
          </div>

          <p className="petites-caps mb-2 font-titre text-sm text-or">Images de décor</p>
          <div className="flex gap-2">
            <button type="button" className={bouton} aria-pressed={images} onClick={() => modifier({ images: true })}>
              Afficher
            </button>
            <button type="button" className={bouton} aria-pressed={!images} onClick={() => modifier({ images: false })}>
              Masquer
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
