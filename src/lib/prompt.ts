/**
 * Construction des messages envoyés au modèle.
 *
 *  - System prompt = bible (content/bible.md) + règles d'écriture (content/regles-ecriture.md)
 *  - Message utilisateur = continuité + 5 derniers résumés + options + « Écris l'épisode suivant. »
 */
import "server-only";
import { CONFIG, DRAMAS, LONGUEURS } from "@/config";
import { lireBible, lireRegles } from "./contenu";
import type { Episode, OptionsEpisode } from "./types";

export function construireSystemPrompt(): string {
  return `${lireBible().trim()}\n\n---\n\n${lireRegles().trim()}\n`;
}

function ligneOption(libelle: string, valeur: string | undefined) {
  return `- ${libelle} : ${valeur && valeur.trim() ? valeur.trim() : "libre (à toi de choisir)"}`;
}

export function construireMessageEpisode(params: {
  numero: number;
  continuite: string;
  precedents: Episode[];
  options: OptionsEpisode;
}): string {
  const { numero, continuite, precedents, options } = params;

  const derniers = precedents.slice(-CONFIG.nombreResumesPrecedents);
  const resumes = derniers.length
    ? derniers
        .map((e) => `**Épisode ${e.numero} — « ${e.titre} »**\n${e.resume?.trim() || "(résumé indisponible)"}`)
        .join("\n\n")
    : "Aucun épisode précédent : c'est le tout premier épisode de la série.";

  const longueur = LONGUEURS[options.longueur ?? "normale"] ?? LONGUEURS.normale;
  const minutes = Math.round(longueur.mots / CONFIG.motsParMinute);

  const lignesOptions = [
    ligneOption("Type de soirée", options.type === "Surprise" ? "surprise : étonne-moi" : options.type),
    ligneOption(
      "Personnages à mettre en avant",
      options.personnages?.length ? options.personnages.join(", ") : undefined,
    ),
    ligneOption("Lieu", options.lieu),
    ligneOption("Humeur", options.humeur),
    `- Dose de drame : ${options.drama ? DRAMAS[options.drama] : "à toi de la doser (règle C11) : pas une embrouille à chaque épisode, jamais deux vraies embrouilles d'affilée, et pas toujours entre les mêmes"}`,
    "- Fil secondaire : la vie d'un ami (règle C12), en choisissant un ami qui n'a pas été au centre récemment",
    `- Longueur visée : environ ${longueur.mots.toLocaleString("fr-FR")} mots (≈ ${minutes} minutes de lecture)`,
    options.idee?.trim()
      ? `- Idée du lecteur (à suivre en priorité, même si elle bouscule la continuité) : « ${options.idee.trim()} »`
      : "- Idée du lecteur : aucune",
  ];

  return [
    "## 1. État de continuité actuel",
    "",
    continuite.trim(),
    "",
    "## 2. Résumés des derniers épisodes (du plus ancien au plus récent)",
    "",
    resumes,
    "",
    "## 3. Options choisies pour ce soir",
    "",
    ...lignesOptions,
    "",
    "## 4. Consigne",
    "",
    `Écris l'épisode suivant. C'est l'épisode ${numero}.`,
    "- Les prix s'écrivent tels quels : jamais « estimation fictive », ni « fictif », ni de précaution entre parenthèses après un montant.",
    "- Les tenues (C5) : chacun s'habille selon son style (bible) ; jamais une tenue, une pièce signature ou une marque de chaussures déjà décrite dans les derniers épisodes (voir la continuité).",
    `Commence directement par la ligne \`# Épisode ${numero} — « Titre »\`, puis l'histoire en Markdown, sans aucun commentaire avant ou après.`,
  ].join("\n");
}

/* ------------------------------------------------------------------ */
/* Second appel : résumé + mise à jour de la continuité                */
/* ------------------------------------------------------------------ */

export const SYSTEM_CONTINUITE = `Tu es le gardien de la continuité d'une série de fiction en français, « Les Soirs de Mayfair » (Delio Kwedi Bilog, qui supervise les chambres et les suites des Hôtels Bilog, les hôtels de la maison de joaillerie de sa mère, ses dîners privés, son cercle d'amis filmé pour une télé-réalité).
On te donne l'état de continuité tel qu'il était avant un épisode, puis le texte complet de cet épisode.
Tu réponds en JSON avec deux champs :
- "resume" : le résumé de l'épisode, 5 lignes maximum, en français, factuel (ce qui s'est passé, ce qui a changé).
- "continuite" : l'état de continuité MIS À JOUR, en Markdown, qui remplace entièrement l'ancien.

Pour la continuité :
- Garde tout ce qui reste vrai de l'ancien état, mets à jour ce que l'épisode a changé, retire ce qui est clos depuis longtemps et n'a plus d'utilité.
- Couvre au minimum : la période et le lieu actuels ; où se trouve chaque personnage ; qui est en couple, qui se rapproche, qui est fâché avec qui ; où en sont les Hôtels Bilog (Bilog Mayfair : les suites refaites, les clients, la réputation ; le chantier et l'ouverture de Bilog Grasse ; les grandes soirées ; la Bourse Bilog, la Collection Bilog, ses acquisitions et ses prêts ; les décisions) ; les projets du moment de chaque ami (Sebastian, Amara, Raphaël, Charlotte, Noah, Julian : où en est chacun) ; une section « Température du groupe » (les embrouilles ouvertes : qui, pourquoi, où on en est ; les piques qui ont laissé une trace ; les alliances ; les embrouilles réglées) ; le prochain dîner privé ; les cadeaux offerts ; les promesses faites ; les intrigues ouvertes et celles qui viennent de se fermer ; les invités des dîners devenus récurrents ; les tenues marquantes du dernier épisode (pour ne pas les répéter).
- Delio n'a ni marque de parfum ni galerie : si l'ancien état parle encore de DEXY ou de la Galerie Bilog, transpose dans les Hôtels Bilog (la Galerie Bilog devient Bilog Mayfair et ses salons, sa grande soirée devient celle des Hôtels Bilog, son directeur Hugo Lambert devient le directeur général de Bilog Mayfair) ou retire ce qui n'a pas d'équivalent. Les mots « DEXY » et « Galerie Bilog » ne doivent plus apparaître.
- Les prix s'écrivent tels quels, sans « estimation fictive » ni précaution entre parenthèses.
- Commence par « # État de continuité », puis des sections courtes en listes à puces. Reste concis : c'est un aide-mémoire pour l'auteur, pas un récit.
- N'invente rien qui ne soit pas dans l'ancien état ou dans l'épisode.`;

export function construireMessageContinuite(params: { continuiteAvant: string; texteEpisode: string }): string {
  return [
    "<continuite_avant_episode>",
    params.continuiteAvant.trim(),
    "</continuite_avant_episode>",
    "",
    "<episode>",
    params.texteEpisode.trim(),
    "</episode>",
    "",
    "Produis le résumé de cet épisode et l'état de continuité mis à jour.",
  ].join("\n");
}
