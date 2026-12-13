/**
 * Découpe le Markdown d'un épisode en « segments » pour la mise en page du lecteur :
 *   - titre        : « # Épisode N — « Titre » » + la ligne d'ambiance en italique
 *   - md           : du Markdown ordinaire (scènes, paragraphes, dialogues…)
 *   - decor        : une balise [[decor: … | …]] (jamais affichée telle quelle)
 *   - chat         : des messages du groupe « THE USUAL SUSPECTS » (bulles)
 *   - confessionnal: un confessionnal face caméra (encadré)
 *
 * Fonctionne aussi sur un texte incomplet (pendant le streaming).
 */
import { CONFIG } from "@/config";
import { analyserLigneTitre, REGEX_DECOR } from "./recit";

export type Segment =
  | { type: "titre"; numero: number | null; titre: string; ambiance?: string }
  | { type: "md"; texte: string }
  | { type: "decor"; index: number; legende: string }
  | { type: "chat"; messages: { nom: string; texte: string }[] }
  | { type: "confessionnal"; nom: string; texte: string };

// « **THE USUAL SUSPECTS** — Sebastian : message »
const RE_CHAT = /^\s*(?:[-*]\s+)?\*\*\s*THE USUAL SUSPECTS\s*\*\*\s*[—–-]\s*\*{0,2}([^:*]{1,40}?)\*{0,2}\s*:\s*(.+)$/i;
// « **THE USUAL SUSPECTS** » seul sur sa ligne (en-tête d'un échange)
const RE_CHAT_ENTETE = /^\s*\*\*\s*THE USUAL SUSPECTS\s*\*\*\s*(?:\(.*\))?\s*:?\s*$/i;
// Sous un en-tête : « **Sebastian :** message » ou « Sebastian : message » (un seul mot avec majuscule)
const RE_CHAT_MESSAGE_GRAS = /^\s*(?:[-*]\s+)?\*\*([^*:\n]{1,30}?)\s*(?::\s*\*\*|\*\*\s*:)\s*(.+)$/;
const RE_CHAT_MESSAGE_SIMPLE = /^\s*(?:[-*]\s+)?(\p{Lu}[\p{L}'’-]{1,20})\s*:\s*(.+)$/u;
// « > **CONFESSIONNAL — CHARLOTTE** » (avec ou sans « > »)
const RE_CONFESSIONNAL = /^\s*(>\s*)?\*\*\s*CONFESSIONNAL\s*(?:[—–:-]\s*)?([^*]*?)\s*\*\*\s*(.*)$/i;
// Début de réplique théâtre : « **DELIO :** » ou « **DELIO** : » (éventuellement dans une citation)
const RE_REPLIQUE = /^(\s*>\s*)?\*\*[^*\n]{1,40}?(?:\s*:\s*\*\*|\*\*\s*:)/;

/** Retire une balise de décor encore incomplète à la fin du texte (pendant le streaming). */
function retirerBaliseIncomplete(texte: string): string {
  const debut = texte.lastIndexOf("[[");
  if (debut !== -1 && texte.indexOf("]]", debut) === -1) return texte.slice(0, debut);
  return texte.endsWith("[") ? texte.slice(0, -1) : texte;
}

function estItalique(ligne: string) {
  const l = ligne.trim();
  return (/^\*[^*].*\*$/.test(l) || /^_[^_].*_$/.test(l)) && l.length > 2;
}

export function decouperEnSegments(texteBrut: string): Segment[] {
  const lignes = retirerBaliseIncomplete(texteBrut).replace(/\r\n/g, "\n").split("\n");
  const segments: Segment[] = [];
  let tampon: string[] = [];
  let indexDecor = 0;
  let titreVu = false;

  const viderTampon = () => {
    const texte = tampon.join("\n");
    if (texte.trim()) segments.push({ type: "md", texte });
    tampon = [];
  };

  /** Ajoute une ligne de Markdown, en séparant les répliques collées les unes aux autres. */
  const ajouterLigne = (ligne: string) => {
    const precedente = tampon[tampon.length - 1];
    const replique = ligne.match(RE_REPLIQUE);
    if (replique && precedente !== undefined && precedente.trim() !== "" && precedente.trim() !== ">") {
      tampon.push(replique[1] ? ">" : "");
    }
    tampon.push(ligne);
  };

  for (let i = 0; i < lignes.length; i++) {
    const ligne = lignes[i];

    /* Titre de l'épisode (première ligne « # ») + ligne d'ambiance */
    if (!titreVu && /^#\s+/.test(ligne)) {
      titreVu = true;
      viderTampon();
      const { numero, titre } = analyserLigneTitre(ligne);
      let j = i + 1;
      while (j < lignes.length && !lignes[j].trim()) j++;
      let ambiance: string | undefined;
      if (j < lignes.length && estItalique(lignes[j]) && j + 1 < lignes.length) {
        ambiance = lignes[j].trim().slice(1, -1).trim();
        i = j;
      }
      segments.push({ type: "titre", numero, titre, ambiance });
      continue;
    }

    /* Balises de décor (normalement seules sur leur ligne) */
    if (ligne.includes("[[")) {
      const morceaux: (string | { legende: string })[] = [];
      let dernier = 0;
      for (const m of ligne.matchAll(REGEX_DECOR)) {
        morceaux.push(ligne.slice(dernier, m.index));
        morceaux.push({ legende: m[2].trim() });
        dernier = (m.index ?? 0) + m[0].length;
      }
      if (morceaux.length) {
        morceaux.push(ligne.slice(dernier));
        for (const morceau of morceaux) {
          if (typeof morceau === "string") {
            if (morceau.trim()) ajouterLigne(morceau.trim());
          } else {
            viderTampon();
            if (indexDecor < CONFIG.maxDecorsParEpisode) {
              segments.push({ type: "decor", index: indexDecor, legende: morceau.legende });
            }
            indexDecor++;
          }
        }
        continue;
      }
    }

    /* Confessionnal */
    const conf = ligne.match(RE_CONFESSIONNAL);
    if (conf) {
      viderTampon();
      const enCitation = Boolean(conf[1]);
      const contenu: string[] = conf[3]?.trim() ? [conf[3].trim()] : [];
      let j = i + 1;
      while (j < lignes.length) {
        const suivante = lignes[j];
        if (/^\s*>/.test(suivante)) {
          contenu.push(suivante.replace(/^\s*>\s?/, ""));
        } else if (!enCitation && suivante.trim() && !RE_CONFESSIONNAL.test(suivante)) {
          // Confessionnal écrit sans « > » : on prend le paragraphe qui suit.
          contenu.push(suivante);
        } else {
          break;
        }
        j++;
      }
      segments.push({ type: "confessionnal", nom: conf[2].trim() || "…", texte: contenu.join("\n").trim() });
      i = j - 1;
      continue;
    }

    /* Messages du groupe THE USUAL SUSPECTS */
    const chat = ligne.match(RE_CHAT);
    const entete = !chat && RE_CHAT_ENTETE.test(ligne);
    if (chat || entete) {
      viderTampon();
      const messages: { nom: string; texte: string }[] = chat ? [{ nom: chat[1].trim(), texte: chat[2].trim() }] : [];
      let j = i + 1;
      while (j < lignes.length) {
        // Les messages peuvent être séparés par une ligne vide.
        let k = j;
        while (k < lignes.length && !lignes[k].trim()) k++;
        if (k >= lignes.length || k - j > 1) break;
        const m =
          lignes[k].match(RE_CHAT) ??
          (entete ? (lignes[k].match(RE_CHAT_MESSAGE_GRAS) ?? lignes[k].match(RE_CHAT_MESSAGE_SIMPLE)) : null);
        if (!m) break;
        messages.push({ nom: m[1].trim(), texte: m[2].trim() });
        j = k + 1;
      }
      segments.push({ type: "chat", messages });
      i = j - 1;
      continue;
    }

    ajouterLigne(ligne);
  }
  viderTampon();
  return segments;
}
