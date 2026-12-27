/**
 * POST /api/generer
 *
 * Écrit un épisode en streaming. Le corps de la requête est soit :
 *   { "options": { type, personnages, lieu, humeur, drama, longueur, idee, qualiteMax } }  → épisode suivant
 *   { "regenerer": "<id>" }                                                         → réécrit le dernier épisode
 *
 * La réponse est un flux NDJSON : un événement JSON par ligne (voir EvenementGeneration).
 * Si le navigateur se déconnecte (téléphone en veille…), l'écriture continue côté serveur
 * et l'épisode est quand même enregistré dans la bibliothèque.
 */
import { z } from "zod";
import { CONFIG, DRAMAS, LONGUEURS } from "@/config";
import { creerClient, erreurLisible, ErreurRefus } from "@/lib/anthropic";
import { mettreAJourContinuite, streamerEpisode } from "@/lib/moteur";
import { construireMessageEpisode } from "@/lib/prompt";
import { detecterPersonnages, extraireDecors, extraireTitre } from "@/lib/recit";
import {
  ecrireContinuite,
  enregistrerEpisode,
  lireContinuite,
  lireEpisode,
  listerEpisodes,
  nouvelIdEpisode,
} from "@/lib/stockage";
import type { Decor, Episode, EvenementGeneration, OptionsEpisode } from "@/lib/types";
import { chercherImageDecor } from "@/lib/unsplash";
import { libererVerrou, prendreVerrou } from "@/lib/verrou";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 600;

const texteCourt = (max: number) => z.string().trim().max(max).optional();

const SchemaCorps = z.object({
  regenerer: z.string().max(64).optional(),
  options: z
    .object({
      type: texteCourt(60),
      personnages: z.array(z.string().trim().max(40)).max(20).optional(),
      lieu: texteCourt(120),
      humeur: texteCourt(60),
      drama: z.enum(Object.keys(DRAMAS) as [keyof typeof DRAMAS]).optional(),
      longueur: z.enum(Object.keys(LONGUEURS) as [keyof typeof LONGUEURS]).optional(),
      idee: texteCourt(2000),
      qualiteMax: z.boolean().optional(),
    })
    .optional(),
});

function reponseErreur(statut: number, code: string, titre: string, message: string) {
  return Response.json({ code, titre, message }, { status: statut });
}

export async function POST(requete: Request) {
  /* 1. Lecture et validation de la demande ------------------------------------------- */
  let corps: z.infer<typeof SchemaCorps>;
  try {
    corps = SchemaCorps.parse(await requete.json());
  } catch {
    return reponseErreur(400, "demande_invalide", "Demande invalide", "Les options envoyées sont illisibles.");
  }

  if (!prendreVerrou()) {
    return reponseErreur(
      409,
      "deja_en_cours",
      "Un épisode est déjà en train de s'écrire",
      "Patiente une ou deux minutes : il apparaîtra dans la bibliothèque dès qu'il sera terminé.",
    );
  }

  /* 2. Préparation : numéro, continuité de départ, épisodes précédents ---------------- */
  let options: OptionsEpisode;
  let numero: number;
  let continuiteAvant: string;
  let precedents: Episode[];
  let id: string;
  const tous = listerEpisodes();

  if (corps.regenerer) {
    const ancien = lireEpisode(corps.regenerer);
    if (!ancien) {
      libererVerrou();
      return reponseErreur(404, "introuvable", "Épisode introuvable", "Cet épisode n'existe plus.");
    }
    if (tous[tous.length - 1]?.id !== ancien.id) {
      libererVerrou();
      return reponseErreur(
        409,
        "pas_le_dernier",
        "Régénération impossible",
        "Seul le dernier épisode peut être régénéré : les suivants dépendent de celui-ci.",
      );
    }
    options = ancien.options;
    numero = ancien.numero;
    continuiteAvant = ancien.continuiteAvant;
    precedents = tous.filter((e) => e.numero < ancien.numero);
    id = ancien.id;
  } else {
    options = corps.options ?? {};
    numero = (tous[tous.length - 1]?.numero ?? 0) + 1;
    continuiteAvant = lireContinuite();
    precedents = tous;
    id = nouvelIdEpisode(numero);
  }

  const modele = options.qualiteMax ? CONFIG.modeleQualiteMax : CONFIG.modeleParDefaut;
  const message = construireMessageEpisode({ numero, continuite: continuiteAvant, precedents, options });
  const regeneration = Boolean(corps.regenerer);

  /* 3. Flux de réponse ------------------------------------------------------------------ */
  const encodeur = new TextEncoder();
  let clientParti = false;

  const flux = new ReadableStream<Uint8Array>({
    async start(controleur) {
      const envoyer = (evenement: EvenementGeneration) => {
        if (clientParti) return;
        try {
          controleur.enqueue(encodeur.encode(JSON.stringify(evenement) + "\n"));
        } catch {
          clientParti = true; // le navigateur a fermé la connexion : on continue sans lui
        }
      };

      const decors: Decor[] = [];
      const recherchesDecor: Promise<void>[] = [];

      try {
        const client = creerClient();
        envoyer({ type: "debut", numero, modele, regeneration, images: Boolean(process.env.UNSPLASH_ACCESS_KEY?.trim()) });

        /* 3a. Écriture de l'épisode, morceau par morceau */
        let texte = "";
        const stream = streamerEpisode(client, { modele, message });
        for await (const evenement of stream) {
          if (evenement.type !== "content_block_delta" || evenement.delta.type !== "text_delta") continue;
          texte += evenement.delta.text;
          envoyer({ type: "texte", texte: evenement.delta.text });

          // Dès qu'une balise [[decor: …]] est complète, on lance la recherche de photo en parallèle.
          const balises = extraireDecors(texte);
          for (let i = decors.length; i < balises.length; i++) {
            const decor: Decor = { ...balises[i], image: null };
            decors.push(decor);
            recherchesDecor.push(
              chercherImageDecor(decor.requete).then((image) => {
                decor.image = image;
                envoyer({ type: "decor", index: i, decor });
              }),
            );
          }
        }

        const final = await stream.finalMessage();
        if (final.stop_reason === "refusal") throw new ErreurRefus();
        if (!texte.trim()) throw new Error("Le modèle n'a renvoyé aucun texte.");
        await Promise.allSettled(recherchesDecor);

        /* 3b. Enregistrement de l'épisode (avant la continuité : rien n'est perdu si elle échoue) */
        const episode: Episode = {
          id,
          numero,
          titre: extraireTitre(texte),
          texte,
          dateCreation: new Date().toISOString(),
          options,
          modele: final.model ?? modele,
          decors,
          resume: null,
          personnages: detecterPersonnages(texte),
          continuiteAvant,
          statutContinuite: "en_attente",
          tronque: final.stop_reason === "max_tokens",
        };
        enregistrerEpisode(episode);
        // Une régénération repart de l'état d'avant l'ancienne version.
        if (regeneration) ecrireContinuite(continuiteAvant);
        envoyer({ type: "enregistre", id, numero, titre: episode.titre, tronque: Boolean(episode.tronque) });

        /* 3c. Second appel : résumé + continuité */
        envoyer({ type: "continuite", statut: "en_cours" });
        try {
          const resultat = await mettreAJourContinuite(client, { continuiteAvant, texteEpisode: texte });
          episode.resume = resultat.resume;
          episode.statutContinuite = "ok";
          enregistrerEpisode(episode);
          ecrireContinuite(resultat.continuite);
          envoyer({ type: "continuite", statut: "ok", resume: resultat.resume });
        } catch (erreur) {
          console.error("[generer] Mise à jour de la continuité impossible :", erreur);
          const lisible = erreurLisible(erreur);
          episode.statutContinuite = "erreur";
          episode.erreurContinuite = `${lisible.titre} : ${lisible.message}`;
          enregistrerEpisode(episode);
          envoyer({ type: "continuite", statut: "erreur", message: episode.erreurContinuite });
        }

        envoyer({ type: "fin" });
      } catch (erreur) {
        console.error("[generer] Échec de la génération :", erreur);
        envoyer({ type: "erreur", ...erreurLisible(erreur) });
      } finally {
        libererVerrou();
        if (!clientParti) {
          try {
            controleur.close();
          } catch {
            /* déjà fermé */
          }
        }
      }
    },
    cancel() {
      clientParti = true;
    },
  });

  return new Response(flux, {
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      "X-Accel-Buffering": "no",
    },
  });
}
