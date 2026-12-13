/**
 * Lecteur d'un épisode enregistré.
 */
import type { Metadata } from "next";
import Link from "next/link";
import { LecteurEpisode } from "@/components/LecteurEpisode";
import { lireEpisode, listerEpisodes } from "@/lib/stockage";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const episode = lireEpisode(id);
  return { title: episode ? `Épisode ${episode.numero} — ${episode.titre} · Les Soirs de Mayfair` : "Épisode introuvable" };
}

export default async function PageLecteur({ params }: Props) {
  const { id } = await params;
  const episode = lireEpisode(id);

  if (!episode) {
    return (
      <div className="py-16 text-center">
        <p className="font-titre text-3xl italic">Cet épisode n&apos;existe plus.</p>
        <Link href="/bibliotheque" className="mt-6 inline-block text-or underline underline-offset-4">
          Retour à la bibliothèque
        </Link>
      </div>
    );
  }

  const tous = listerEpisodes();
  const position = tous.findIndex((e) => e.id === id);
  const precedent = position > 0 ? tous[position - 1] : null;
  const suivant = position >= 0 && position < tous.length - 1 ? tous[position + 1] : null;

  return (
    <LecteurEpisode
      episode={episode}
      precedent={precedent ? { id: precedent.id, numero: precedent.numero, titre: precedent.titre } : null}
      suivant={suivant ? { id: suivant.id, numero: suivant.numero, titre: suivant.titre } : null}
      estLeDernier={!suivant}
    />
  );
}
