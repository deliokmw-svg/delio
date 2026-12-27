/**
 * Types partagés entre le serveur et le navigateur.
 */
import type { Drama, Longueur } from "@/config";

/** Options choisies sur l'accueil (toutes facultatives). */
export interface OptionsEpisode {
  type?: string;
  personnages?: string[];
  lieu?: string;
  humeur?: string;
  drama?: Drama;
  longueur?: Longueur;
  idee?: string;
  qualiteMax?: boolean;
}

/** Photo Unsplash trouvée pour une balise de décor. */
export interface ImageDecor {
  url: string;
  auteur: string;
  lienAuteur: string;
  lienPhoto: string;
  couleur?: string;
  description?: string;
}

/** Une balise [[decor: requête | LÉGENDE]] et, si on l'a trouvée, sa photo. */
export interface Decor {
  requete: string;
  legende: string;
  image: ImageDecor | null;
}

export type StatutContinuite = "en_attente" | "ok" | "erreur";

/** Un épisode tel qu'il est stocké dans data/episodes/<id>.json */
export interface Episode {
  id: string;
  numero: number;
  titre: string;
  texte: string;
  dateCreation: string;
  options: OptionsEpisode;
  modele: string;
  decors: Decor[];
  resume: string | null;
  personnages: string[];
  /** État de continuité AVANT cet épisode : sert à régénérer ou supprimer proprement. */
  continuiteAvant: string;
  statutContinuite: StatutContinuite;
  erreurContinuite?: string;
  /** Vrai si le modèle a été coupé par la limite de longueur. */
  tronque?: boolean;
}

/** Version allégée pour la bibliothèque (sans le texte complet). */
export type ResumeEpisode = Pick<
  Episode,
  "id" | "numero" | "titre" | "dateCreation" | "options" | "resume" | "personnages" | "statutContinuite"
> & { mots: number };

/** Événements envoyés par /api/generer, un objet JSON par ligne. */
export type EvenementGeneration =
  | { type: "debut"; numero: number; modele: string; regeneration: boolean; images: boolean }
  | { type: "texte"; texte: string }
  | { type: "decor"; index: number; decor: Decor }
  | { type: "enregistre"; id: string; numero: number; titre: string; tronque: boolean }
  | { type: "continuite"; statut: "en_cours" | "ok" | "erreur"; message?: string; resume?: string }
  | { type: "fin" }
  | { type: "erreur"; code: string; titre: string; message: string };

/** Erreur lisible par un humain, renvoyée au navigateur. */
export interface ErreurLisible {
  code: string;
  titre: string;
  message: string;
}
