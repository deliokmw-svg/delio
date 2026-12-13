/**
 * GET    /api/episodes/<id>  → l'épisode complet
 * DELETE /api/episodes/<id>  → supprime l'épisode.
 *   Si c'est le dernier, la continuité revient à son état d'avant cet épisode.
 */
import { ecrireContinuite, lireEpisode, listerEpisodes, supprimerEpisode } from "@/lib/stockage";
import { generationEnCours } from "@/lib/verrou";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Contexte = { params: Promise<{ id: string }> };

export async function GET(_requete: Request, { params }: Contexte) {
  const { id } = await params;
  const episode = lireEpisode(id);
  if (!episode) {
    return Response.json({ titre: "Épisode introuvable", message: "Cet épisode n'existe plus." }, { status: 404 });
  }
  return Response.json(episode);
}

export async function DELETE(_requete: Request, { params }: Contexte) {
  const { id } = await params;
  const episode = lireEpisode(id);
  if (!episode) {
    return Response.json({ titre: "Épisode introuvable", message: "Cet épisode n'existe plus." }, { status: 404 });
  }
  if (generationEnCours()) {
    return Response.json(
      { titre: "Patiente un instant", message: "Un épisode est en train de s'écrire. Réessaie quand il sera terminé." },
      { status: 409 },
    );
  }

  const tous = listerEpisodes();
  const estLeDernier = tous[tous.length - 1]?.id === id;
  supprimerEpisode(id);
  if (estLeDernier) ecrireContinuite(episode.continuiteAvant);

  return Response.json({ ok: true, continuiteRestauree: estLeDernier });
}
