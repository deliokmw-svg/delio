/**
 * Accueil « Ce soir ».
 */
import { CeSoir } from "@/components/CeSoir";
import { cleApiManquante } from "@/lib/anthropic";
import { dernierEpisode } from "@/lib/stockage";
import { generationEnCours } from "@/lib/verrou";

export const dynamic = "force-dynamic";

export default async function PageCeSoir({ searchParams }: { searchParams: Promise<{ lancer?: string }> }) {
  const { lancer } = await searchParams;
  const dernier = dernierEpisode();

  return (
    <CeSoir
      cleManquante={cleApiManquante()}
      prochainNumero={(dernier?.numero ?? 0) + 1}
      dernier={dernier ? { id: dernier.id, numero: dernier.numero, titre: dernier.titre } : null}
      generationServeur={generationEnCours()}
      lancerAuto={lancer === "1"}
    />
  );
}
