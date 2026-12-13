/**
 * POST /api/episodes/<id>/continuite
 * Relance le second appel (résumé + continuité) si celui-ci avait échoué.
 * Possible uniquement pour le dernier épisode, pour ne pas mélanger les états.
 */
import { creerClient, erreurLisible } from "@/lib/anthropic";
import { mettreAJourContinuite } from "@/lib/moteur";
import { ecrireContinuite, enregistrerEpisode, lireEpisode, listerEpisodes } from "@/lib/stockage";
import { libererVerrou, prendreVerrou } from "@/lib/verrou";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

export async function POST(_requete: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const episode = lireEpisode(id);
  if (!episode) {
    return Response.json({ titre: "Épisode introuvable", message: "Cet épisode n'existe plus." }, { status: 404 });
  }
  const tous = listerEpisodes();
  if (tous[tous.length - 1]?.id !== id) {
    return Response.json(
      {
        titre: "Impossible pour cet épisode",
        message: "La continuité ne peut être recalculée que pour le dernier épisode. Tu peux la corriger à la main.",
      },
      { status: 409 },
    );
  }
  if (!prendreVerrou()) {
    return Response.json(
      { titre: "Patiente un instant", message: "Un épisode est en train de s'écrire." },
      { status: 409 },
    );
  }

  try {
    const resultat = await mettreAJourContinuite(creerClient(), {
      continuiteAvant: episode.continuiteAvant,
      texteEpisode: episode.texte,
    });
    episode.resume = resultat.resume;
    episode.statutContinuite = "ok";
    delete episode.erreurContinuite;
    enregistrerEpisode(episode);
    ecrireContinuite(resultat.continuite);
    return Response.json({ ok: true, resume: resultat.resume });
  } catch (erreur) {
    const lisible = erreurLisible(erreur);
    episode.statutContinuite = "erreur";
    episode.erreurContinuite = `${lisible.titre} : ${lisible.message}`;
    enregistrerEpisode(episode);
    return Response.json(lisible, { status: 502 });
  } finally {
    libererVerrou();
  }
}
