/**
 * Bibliothèque : tous les épisodes, du plus récent au plus ancien.
 */
import { Bibliotheque } from "@/components/Bibliotheque";
import { listerEpisodes, versResume } from "@/lib/stockage";

export const dynamic = "force-dynamic";
export const metadata = { title: "Bibliothèque · Les Soirs de Mayfair" };

export default function PageBibliotheque() {
  const episodes = listerEpisodes().map(versResume).reverse();
  return <Bibliotheque episodes={episodes} />;
}
