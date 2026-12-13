/**
 * Continuité : afficher, modifier à la main, réinitialiser.
 */
import { EditeurContinuite } from "@/components/EditeurContinuite";
import { lireContinuite } from "@/lib/stockage";

export const dynamic = "force-dynamic";
export const metadata = { title: "Continuité · Les Soirs de Mayfair" };

export default function PageContinuite() {
  return <EditeurContinuite contenuInitial={lireContinuite()} />;
}
