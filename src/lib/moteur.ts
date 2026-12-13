/**
 * Le moteur de génération : appel streamé pour écrire l'épisode, puis second appel
 * (non streamé) pour le résumé et la mise à jour de la continuité.
 */
import "server-only";
import type Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import { CONFIG } from "@/config";
import { BETAS_FALLBACK, ErreurFormat, ErreurRefus } from "./anthropic";
import { construireMessageContinuite, construireSystemPrompt, SYSTEM_CONTINUITE } from "./prompt";

/** Lance l'écriture streamée d'un épisode. */
export function streamerEpisode(client: Anthropic, params: { modele: string; message: string }) {
  return client.beta.messages.stream({
    model: params.modele,
    max_tokens: CONFIG.maxTokensHistoire,
    betas: [...BETAS_FALLBACK],
    // En cas de refus par prudence, l'API bascule seule sur un modèle de secours.
    fallbacks: "default",
    output_config: { effort: CONFIG.effortHistoire },
    // La bible + les règles ne changent pas d'un épisode à l'autre : on les met en cache
    // (moins cher et plus rapide si on régénère dans les minutes qui suivent).
    system: [{ type: "text", text: construireSystemPrompt(), cache_control: { type: "ephemeral" } }],
    messages: [{ role: "user", content: params.message }],
  });
}

/** Schéma strict de la réponse du second appel. */
const SchemaContinuite = z.object({
  resume: z.string(),
  continuite: z.string(),
});

export type ResultatContinuite = z.infer<typeof SchemaContinuite>;

/** Second appel : résumé (5 lignes max) + nouvel état de continuité. JSON validé. */
export async function mettreAJourContinuite(
  client: Anthropic,
  params: { continuiteAvant: string; texteEpisode: string },
): Promise<ResultatContinuite> {
  const reponse = await client.beta.messages.parse({
    model: CONFIG.modeleContinuite,
    max_tokens: CONFIG.maxTokensContinuite,
    betas: [...BETAS_FALLBACK],
    fallbacks: "default",
    output_config: { effort: CONFIG.effortContinuite, format: betaZodOutputFormat(SchemaContinuite) },
    system: SYSTEM_CONTINUITE,
    messages: [{ role: "user", content: construireMessageContinuite(params) }],
  });

  if (reponse.stop_reason === "refusal") {
    throw new ErreurRefus("Le modèle a refusé de mettre à jour la continuité.");
  }
  if (reponse.stop_reason === "max_tokens") {
    throw new ErreurFormat("La mise à jour de la continuité a été coupée (réponse trop longue).");
  }

  // Validation : le SDK a déjà vérifié le JSON contre le schéma ; on vérifie en plus que rien n'est vide.
  const resultat = reponse.parsed_output;
  if (!resultat) {
    throw new ErreurFormat("La réponse de mise à jour de la continuité n'est pas un JSON valide.");
  }
  const resume = resultat.resume.trim();
  const continuite = resultat.continuite.trim();
  if (!resume || !continuite) {
    throw new ErreurFormat("La mise à jour de la continuité est revenue vide.");
  }
  return { resume, continuite };
}
