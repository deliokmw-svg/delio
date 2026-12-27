/**
 * Lecture des fichiers de contenu : la bible (content/bible.md) et les règles d'écriture
 * (content/regles-ecriture.md). Uniquement côté serveur.
 */
import "server-only";
import fs from "node:fs";
import path from "node:path";

const DOSSIER_CONTENU = path.join(process.cwd(), "content");

function lireFichier(nom: string): string {
  const chemin = path.join(DOSSIER_CONTENU, nom);
  try {
    return fs.readFileSync(chemin, "utf8");
  } catch {
    throw new Error(`Fichier introuvable : content/${nom}. Il doit exister pour que le site fonctionne.`);
  }
}

export function lireBible(): string {
  return lireFichier("bible.md");
}

export function lireRegles(): string {
  return lireFichier("regles-ecriture.md");
}

/** Une section « ### B4. L'art chez les Bilog — … » de la bible. */
export interface SectionBible {
  code: string; // ex. « B4 », « B4 bis »
  titre: string; // ex. « L'art chez les Bilog — le domaine de Delio (son grand projet) »
  ancre: string; // ex. « b4 »
  contenu: string; // markdown sans la ligne de titre
}

/** Découpe la bible en sections, à partir des titres de niveau 3 (« ### B1. … »). */
export function sectionsBible(): SectionBible[] {
  const lignes = lireBible().split(/\r?\n/);
  const sections: SectionBible[] = [];
  let courante: SectionBible | null = null;
  let tampon: string[] = [];

  const fermer = () => {
    if (courante) {
      courante.contenu = tampon.join("\n").trim();
      sections.push(courante);
    }
  };

  for (const ligne of lignes) {
    const m = ligne.match(/^###\s+(B\d+(?:\s+(?:bis|ter))?)\.\s*(.*)$/i);
    if (m) {
      fermer();
      const code = m[1].replace(/\s+/g, " ");
      courante = {
        code,
        titre: m[2].trim(),
        ancre: code.toLowerCase().replace(/\s+/g, "-"),
        contenu: "",
      };
      tampon = [];
    } else if (courante) {
      tampon.push(ligne);
    }
  }
  fermer();
  return sections;
}

/**
 * Continuité initiale = section B12 de la bible, sans son titre ni la note en italique
 * « (sert de point de départ au fichier de continuité) ».
 */
export function continuiteInitiale(): string {
  const b12 = sectionsBible().find((s) => s.code.toUpperCase() === "B12");
  const corps = (b12?.contenu ?? "")
    .split("\n")
    .filter((l) => !/^\*\(.*\)\*$/.test(l.trim()))
    .join("\n")
    .trim();
  return `# État de continuité\n\n${corps}\n`;
}

/** Vrai si l'utilisateur a déposé son visuel dans public/bilog.jpg */
export function visuelBilogExiste(): boolean {
  return fs.existsSync(path.join(process.cwd(), "public", "bilog.jpg"));
}
