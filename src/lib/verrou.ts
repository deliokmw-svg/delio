/**
 * Petit verrou en mémoire : un seul épisode s'écrit à la fois.
 * Il évite deux épisodes avec le même numéro si on appuie deux fois sur le bouton,
 * ou si on relance pendant qu'un épisode continue de s'écrire après une coupure.
 * (Stocké sur globalThis pour survivre aux rechargements à chaud de `npm run dev`.)
 */
import "server-only";

const globale = globalThis as typeof globalThis & { __generationEnCours?: { depuis: number } | null };

/** Au-delà de ce délai, on considère qu'un verrou oublié est périmé. */
const DUREE_MAX_MS = 15 * 60 * 1000;

export function prendreVerrou(): boolean {
  const actuel = globale.__generationEnCours;
  if (actuel && Date.now() - actuel.depuis < DUREE_MAX_MS) return false;
  globale.__generationEnCours = { depuis: Date.now() };
  return true;
}

export function libererVerrou() {
  globale.__generationEnCours = null;
}

export function generationEnCours(): boolean {
  const actuel = globale.__generationEnCours;
  return Boolean(actuel && Date.now() - actuel.depuis < DUREE_MAX_MS);
}
