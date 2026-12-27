/**
 * Réglages du site « Les Soirs de Mayfair ».
 * C'est ici qu'on change le modèle, les longueurs, et les listes d'options proposées sur l'accueil.
 */

export const CONFIG = {
  /** Modèle utilisé par défaut pour écrire les épisodes. */
  modeleParDefaut: process.env.MODELE_HISTOIRES || "claude-sonnet-5-5",

  /** Modèle utilisé quand on coche « Qualité max ». */
  modeleQualiteMax: process.env.MODELE_QUALITE_MAX || "claude-opus-5-5",

  /** Modèle utilisé pour le second appel (résumé + mise à jour de la continuité). */
  modeleContinuite: process.env.MODELE_CONTINUITE || "claude-sonnet-5-5",

  /**
   * Niveau de réflexion du modèle avant d'écrire (low | medium | high | xhigh | max).
   * « medium » : bon équilibre entre qualité et rapidité du démarrage du streaming.
   */
  effortHistoire: "medium" as const,
  effortContinuite: "low" as const,

  /** Plafond de tokens de sortie (réflexion comprise) : large pour ne jamais couper une histoire. */
  maxTokensHistoire: 64000,
  maxTokensContinuite: 16000,

  /** Nombre de résumés d'épisodes précédents envoyés au modèle. */
  nombreResumesPrecedents: 5,

  /** Nombre maximum d'images de décor par épisode. */
  maxDecorsParEpisode: 3,

  /** Vitesse de lecture utilisée pour estimer le temps de lecture (mots par minute). */
  motsParMinute: 220,
};

export const TYPES_SOIREE = [
  "Dîner privé",
  "Art & galerie",
  "Fête / anniversaire",
  "Voyage / vacances",
  "Romance",
  "Famille",
  "Journée calme",
  "Surprise",
] as const;

export const PERSONNAGES = [
  "Delio",
  "Julian",
  "Sebastian",
  "Amara",
  "Raphaël",
  "Charlotte",
  "Noah",
  "Odile",
  "Alain",
  "Inès",
  "Isabelle",
  "Étienne",
  "Mathilde",
  "Hugo",
  "Zoé",
] as const;

/** Personnages proposés en cases à cocher sur l'accueil (les autres restent reconnus dans la bibliothèque). */
export const PERSONNAGES_OPTIONS = PERSONNAGES.slice(0, 10);

/** Tous les noms qu'on cherche dans le texte pour deviner les personnages principaux d'un épisode. */
export const PERSONNAGES_RECONNUS = [...PERSONNAGES, "Eleanor", "Camille"] as const;

export const LIEUX = [
  "Londres",
  "Paris",
  "Grasse",
  "Capri",
  "Saint-Tropez",
  "Gstaad",
  "Courchevel",
  "New York",
  "Ibiza",
  "Cap d'Antibes",
] as const;

export const HUMEURS = ["drôle", "romantique", "tendu", "glamour", "doux / cocooning"] as const;

/** Dose de drame souhaitée (bible B6 ter, règle C11). Sans choix, l'auteur la dose lui-même. */
export const DRAMAS = {
  aucun: "Aucun : une soirée soudée, sans embrouille",
  pique: "Une pique : une petite friction qui laisse une trace légère",
  explosif: "Explosif : une vraie embrouille, qui ne se règle pas ce soir",
} as const;
export type Drama = keyof typeof DRAMAS;

export const LONGUEURS = {
  courte: { label: "Courte", mots: 1500 },
  normale: { label: "Normale", mots: 2500 },
  longue: { label: "Longue", mots: 4000 },
} as const;

export type Longueur = keyof typeof LONGUEURS;
