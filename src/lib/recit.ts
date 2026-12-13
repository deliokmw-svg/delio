/**
 * Outils d'analyse du texte d'un épisode, utilisés côté serveur ET dans le navigateur :
 * balises de décor, titre, personnages principaux, temps de lecture.
 */
import { CONFIG, PERSONNAGES_RECONNUS } from "@/config";

/** Balise complète : [[decor: requête en anglais | LÉGENDE EN FRANÇAIS]] */
export const REGEX_DECOR = /\[\[\s*d[ée]cor\s*:\s*([^|\]]+?)\s*\|\s*([^\]]+?)\s*\]\]/gi;

/** Liste des balises de décor complètes présentes dans le texte (3 maximum). */
export function extraireDecors(texte: string): { requete: string; legende: string }[] {
  const resultat: { requete: string; legende: string }[] = [];
  for (const m of texte.matchAll(REGEX_DECOR)) {
    if (resultat.length >= CONFIG.maxDecorsParEpisode) break;
    resultat.push({ requete: m[1].trim(), legende: m[2].trim() });
  }
  return resultat;
}

/** « # Épisode 3 — « Darling, Londres n'est pas prête » » → numéro et titre. */
export function analyserLigneTitre(ligne: string): { numero: number | null; titre: string } {
  const sansDiese = ligne.replace(/^#+\s*/, "").trim();
  const m = sansDiese.match(/^[ÉE]pisode\s+(\d+)\s*(?:[—–:-]\s*)?(.*)$/i);
  const reste = (m ? m[2] : sansDiese).trim();
  const titre = reste.replace(/^[«"“]\s*/, "").replace(/\s*[»"”]$/, "").trim();
  return { numero: m ? Number(m[1]) : null, titre: titre || reste };
}

/** Titre de l'épisode (sans « Épisode N — »), lu sur la première ligne « # … ». */
export function extraireTitre(texte: string): string {
  const ligne = texte.split(/\r?\n/).find((l) => /^#\s+/.test(l));
  return ligne ? analyserLigneTitre(ligne).titre : "Sans titre";
}

/** Les personnages les plus présents dans le texte (jusqu'à 5, cités au moins 3 fois). */
export function detecterPersonnages(texte: string): string[] {
  const comptes = PERSONNAGES_RECONNUS.map((nom) => {
    const motif = new RegExp(`(?<![\\p{L}])${nom}(?![\\p{L}])`, "giu");
    return { nom: nom as string, n: (texte.match(motif) ?? []).length };
  });
  return comptes
    .filter((c) => c.n >= 3)
    .sort((a, b) => b.n - a.n)
    .slice(0, 5)
    .map((c) => c.nom);
}

/** Temps de lecture estimé, en minutes (au moins 1). */
export function tempsDeLecture(texte: string): number {
  const mots = texte
    .replace(REGEX_DECOR, " ")
    .split(/\s+/)
    .filter((m) => /[\p{L}\p{N}]/u.test(m)).length;
  return Math.max(1, Math.round(mots / CONFIG.motsParMinute));
}
