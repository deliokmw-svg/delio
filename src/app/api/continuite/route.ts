/**
 * GET  /api/continuite                     → { contenu }
 * PUT  /api/continuite   { contenu }       → enregistre la continuité modifiée à la main
 * POST /api/continuite   { action: "reinitialiser" } → revient à la section B12 de la bible
 */
import { z } from "zod";
import { ecrireContinuite, lireContinuite, reinitialiserContinuite } from "@/lib/stockage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  return Response.json({ contenu: lireContinuite() });
}

export async function PUT(requete: Request) {
  const resultat = z
    .object({ contenu: z.string().max(200_000) })
    .safeParse(await requete.json().catch(() => null));
  if (!resultat.success || !resultat.data.contenu.trim()) {
    return Response.json(
      { titre: "Contenu invalide", message: "La continuité ne peut pas être vide." },
      { status: 400 },
    );
  }
  ecrireContinuite(resultat.data.contenu);
  return Response.json({ ok: true, contenu: lireContinuite() });
}

export async function POST(requete: Request) {
  const corps = (await requete.json().catch(() => null)) as { action?: string } | null;
  if (corps?.action !== "reinitialiser") {
    return Response.json({ titre: "Action inconnue", message: "Action non reconnue." }, { status: 400 });
  }
  return Response.json({ ok: true, contenu: reinitialiserContinuite() });
}
