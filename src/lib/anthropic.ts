/**
 * Client Anthropic (côté serveur uniquement) et traduction des erreurs en messages clairs.
 */
import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import type { ErreurLisible } from "./types";

/**
 * Bêta « server-side fallback » : si le modèle principal décline une demande par prudence,
 * l'API relance automatiquement la même demande sur un modèle de secours, dans le même appel.
 */
export const BETAS_FALLBACK = ["server-side-fallback-2026-07-01"] as const;

/** Vrai si aucune clé n'est configurée dans .env.local */
export function cleApiManquante(): boolean {
  return !process.env.ANTHROPIC_API_KEY?.trim() && !process.env.ANTHROPIC_AUTH_TOKEN?.trim();
}

export function creerClient(): Anthropic {
  const apiKey = process.env.ANTHROPIC_API_KEY?.trim();
  // Le SDK réessaie déjà automatiquement les erreurs passagères (2 fois par défaut).
  return new Anthropic(apiKey ? { apiKey } : {});
}

/** Erreur levée quand le modèle refuse d'écrire (et que le modèle de secours refuse aussi). */
export class ErreurRefus extends Error {}

/** Erreur levée quand la réponse du modèle n'a pas le format attendu. */
export class ErreurFormat extends Error {}

const MESSAGE_CLE =
  "Ajoute ta clé dans le fichier .env.local à la racine du projet (ligne ANTHROPIC_API_KEY=sk-ant-…), " +
  "puis arrête le serveur (Ctrl + C) et relance npm run dev.";

/** Transforme n'importe quelle erreur en message compréhensible, en français. */
export function erreurLisible(erreur: unknown): ErreurLisible {
  // Du plus précis au plus général.
  if (erreur instanceof Anthropic.CredentialsError) {
    return { code: "cle_manquante", titre: "Clé API manquante", message: MESSAGE_CLE };
  }
  if (erreur instanceof Anthropic.AuthenticationError) {
    return {
      code: "cle_invalide",
      titre: "Clé API refusée",
      message: `La clé ANTHROPIC_API_KEY n'est pas valide (faute de frappe, clé supprimée ?). ${MESSAGE_CLE}`,
    };
  }
  if (erreur instanceof Anthropic.PaymentRequiredError) {
    return {
      code: "credit",
      titre: "Crédit épuisé",
      message:
        "Ton compte Anthropic n'a plus de crédit. Recharge-le sur platform.claude.com (Billing), puis réessaie.",
    };
  }
  if (erreur instanceof Anthropic.PermissionDeniedError) {
    return {
      code: "permission",
      titre: "Accès refusé",
      message: "Ta clé n'a pas accès à ce modèle. Vérifie le modèle choisi dans src/config.ts ou les droits de ta clé.",
    };
  }
  if (erreur instanceof Anthropic.NotFoundError) {
    return {
      code: "modele_introuvable",
      titre: "Modèle introuvable",
      message: "Le modèle indiqué dans src/config.ts n'existe pas ou n'est pas disponible pour ta clé.",
    };
  }
  if (erreur instanceof Anthropic.RateLimitError) {
    return {
      code: "quota",
      titre: "Quota atteint",
      message:
        "Trop de demandes en peu de temps, ou limite de dépenses atteinte sur ton compte Anthropic. Attends une minute et réessaie.",
    };
  }
  if (erreur instanceof Anthropic.OverloadedError || erreur instanceof Anthropic.ServiceUnavailableError) {
    return {
      code: "surcharge",
      titre: "Serveurs surchargés",
      message: "Les serveurs d'Anthropic sont très sollicités en ce moment. Réessaie dans quelques minutes.",
    };
  }
  if (erreur instanceof Anthropic.APIConnectionError) {
    return {
      code: "reseau",
      titre: "Coupure réseau",
      message: "Impossible de joindre l'API d'Anthropic. Vérifie la connexion Internet de l'ordinateur qui fait tourner le site.",
    };
  }
  if (erreur instanceof Anthropic.BadRequestError) {
    return {
      code: "requete",
      titre: "Demande refusée par l'API",
      message: erreur.message,
    };
  }
  if (erreur instanceof Anthropic.APIError) {
    return {
      code: "api",
      titre: `Erreur de l'API (${erreur.status ?? "?"})`,
      message: erreur.message,
    };
  }
  if (erreur instanceof ErreurRefus) {
    return {
      code: "refus",
      titre: "Le modèle a refusé d'écrire cet épisode",
      message: "Essaie de reformuler ton idée, ou relance sans idée libre.",
    };
  }
  if (erreur instanceof ErreurFormat) {
    return { code: "format", titre: "Réponse inattendue", message: erreur.message };
  }
  return {
    code: "inconnue",
    titre: "Une erreur est survenue",
    message: erreur instanceof Error ? erreur.message : String(erreur),
  };
}
