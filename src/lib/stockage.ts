/**
 * Stockage des épisodes et de la continuité dans des fichiers du dossier /data.
 *
 * Choix : des fichiers JSON plutôt que SQLite. C'est le plus simple et le plus fiable pour
 * un site personnel : aucune dépendance native à compiler, des fichiers lisibles et
 * faciles à sauvegarder (copier le dossier /data suffit).
 *
 *   data/continuity.md          ← état de continuité actuel (modifiable à la main)
 *   data/episodes/<id>.json     ← un fichier par épisode
 */
import "server-only";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { continuiteInitiale } from "./contenu";
import type { Episode, ResumeEpisode } from "./types";

const DOSSIER_DATA = path.join(process.cwd(), "data");
const DOSSIER_EPISODES = path.join(DOSSIER_DATA, "episodes");
const FICHIER_CONTINUITE = path.join(DOSSIER_DATA, "continuity.md");

function preparerDossiers() {
  fs.mkdirSync(DOSSIER_EPISODES, { recursive: true });
}

/** Écriture « atomique » : on écrit dans un fichier temporaire puis on le renomme,
 *  pour ne jamais laisser un fichier à moitié écrit si le serveur s'arrête. */
function ecrireAtomique(chemin: string, contenu: string) {
  preparerDossiers();
  const temporaire = `${chemin}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(temporaire, contenu, "utf8");
  fs.renameSync(temporaire, chemin);
}

/* ------------------------------------------------------------------ */
/* Continuité                                                          */
/* ------------------------------------------------------------------ */

export function lireContinuite(): string {
  try {
    return fs.readFileSync(FICHIER_CONTINUITE, "utf8");
  } catch {
    // Premier lancement : on part de la section B12 de la bible.
    const initiale = continuiteInitiale();
    ecrireAtomique(FICHIER_CONTINUITE, initiale);
    return initiale;
  }
}

export function ecrireContinuite(contenu: string) {
  ecrireAtomique(FICHIER_CONTINUITE, contenu.endsWith("\n") ? contenu : contenu + "\n");
}

export function reinitialiserContinuite(): string {
  const initiale = continuiteInitiale();
  ecrireAtomique(FICHIER_CONTINUITE, initiale);
  return initiale;
}

/* ------------------------------------------------------------------ */
/* Épisodes                                                            */
/* ------------------------------------------------------------------ */

/** Un identifiant ne contient que des lettres, chiffres et tirets (évite toute traversée de dossier). */
function idValide(id: string) {
  return /^[a-z0-9-]{4,64}$/i.test(id);
}

function cheminEpisode(id: string) {
  if (!idValide(id)) throw new Error("Identifiant d'épisode invalide.");
  return path.join(DOSSIER_EPISODES, `${id}.json`);
}

export function nouvelIdEpisode(numero: number): string {
  return `ep${String(numero).padStart(3, "0")}-${crypto.randomBytes(4).toString("hex")}`;
}

export function enregistrerEpisode(episode: Episode) {
  ecrireAtomique(cheminEpisode(episode.id), JSON.stringify(episode, null, 2));
}

export function lireEpisode(id: string): Episode | null {
  if (!idValide(id)) return null;
  try {
    return JSON.parse(fs.readFileSync(cheminEpisode(id), "utf8")) as Episode;
  } catch {
    return null;
  }
}

export function supprimerEpisode(id: string) {
  try {
    fs.unlinkSync(cheminEpisode(id));
  } catch {
    /* déjà supprimé */
  }
}

/** Tous les épisodes, du plus ancien au plus récent. Les fichiers illisibles sont ignorés. */
export function listerEpisodes(): Episode[] {
  preparerDossiers();
  const episodes: Episode[] = [];
  for (const nom of fs.readdirSync(DOSSIER_EPISODES)) {
    if (!nom.endsWith(".json")) continue;
    try {
      episodes.push(JSON.parse(fs.readFileSync(path.join(DOSSIER_EPISODES, nom), "utf8")) as Episode);
    } catch {
      console.warn(`[stockage] Fichier d'épisode illisible ignoré : ${nom}`);
    }
  }
  return episodes.sort((a, b) => a.numero - b.numero || a.dateCreation.localeCompare(b.dateCreation));
}

export function compterMots(texte: string): number {
  return texte
    .replace(/\[\[[^\]]*\]\]/g, " ")
    .split(/\s+/)
    .filter((m) => /[\p{L}\p{N}]/u.test(m)).length;
}

export function versResume(e: Episode): ResumeEpisode {
  return {
    id: e.id,
    numero: e.numero,
    titre: e.titre,
    dateCreation: e.dateCreation,
    options: e.options,
    resume: e.resume,
    personnages: e.personnages,
    statutContinuite: e.statutContinuite,
    mots: compterMots(e.texte),
  };
}

export function dernierEpisode(): Episode | null {
  const tous = listerEpisodes();
  return tous.length ? tous[tous.length - 1] : null;
}
