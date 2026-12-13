"use client";

/**
 * Lecteur d'un épisode enregistré, avec les boutons « Épisode suivant », « Régénérer », « Supprimer ».
 */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { tempsDeLecture } from "@/lib/recit";
import type { Episode, ErreurLisible } from "@/lib/types";
import { BarreLecture, formaterDate, MessageErreur, nomModele, STYLES_BOUTON } from "./Interface";
import { Recit } from "./Recit";
import { useGeneration } from "./useGeneration";
import { VueGeneration } from "./VueGeneration";

type Voisin = { id: string; numero: number; titre: string } | null;

export function LecteurEpisode({
  episode,
  precedent,
  suivant,
  estLeDernier,
}: {
  episode: Episode;
  precedent: Voisin;
  suivant: Voisin;
  estLeDernier: boolean;
}) {
  const router = useRouter();
  const [erreur, setErreur] = useState<ErreurLisible | null>(null);
  const [suppression, setSuppression] = useState(false);
  const { etat, lancer, reinitialiser, reessayerContinuite } = useGeneration({
    onFin: () => router.refresh(),
  });
  const regeneration = etat.phase !== "inactif";
  const occupe = etat.phase === "connexion" || etat.phase === "ecriture" || etat.phase === "continuite";

  const regenerer = () => {
    if (!confirm("Réécrire cet épisode ? La version actuelle sera remplacée, et la continuité recalculée.")) return;
    setErreur(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
    void lancer({ regenerer: episode.id });
  };

  const supprimer = async () => {
    const message = estLeDernier
      ? "Supprimer cet épisode ? Comme c'est le dernier, la continuité reviendra à son état d'avant cet épisode."
      : "Supprimer cet épisode ? La continuité actuelle ne sera pas modifiée.";
    if (!confirm(message)) return;
    setSuppression(true);
    try {
      const reponse = await fetch(`/api/episodes/${episode.id}`, { method: "DELETE" });
      if (!reponse.ok) {
        const corps = (await reponse.json().catch(() => null)) as { titre?: string; message?: string } | null;
        setErreur({
          code: "suppression",
          titre: corps?.titre ?? "Suppression impossible",
          message: corps?.message ?? `Erreur ${reponse.status}`,
        });
        setSuppression(false);
        return;
      }
      router.push("/bibliotheque");
      router.refresh();
    } catch {
      setErreur({ code: "reseau", titre: "Impossible de joindre le site", message: "Vérifie que npm run dev tourne toujours." });
      setSuppression(false);
    }
  };

  return (
    <div>
      <BarreLecture />

      {regeneration ? (
        <VueGeneration
          etat={etat}
          onReessayerContinuite={etat.episodeId ? () => reessayerContinuite(etat.episodeId!) : undefined}
          actions={
            <button
              type="button"
              className={STYLES_BOUTON.secondaire}
              onClick={() => {
                reinitialiser();
                router.refresh();
              }}
            >
              Fermer
            </button>
          }
        />
      ) : (
        <>
          <p className="petites-caps mb-8 text-center font-titre text-[0.85rem] text-texte-pale">
            {formaterDate(episode.dateCreation)} · {tempsDeLecture(episode.texte)} min de lecture · {nomModele(episode.modele)}
          </p>

          <Recit texte={episode.texte} decors={episode.decors} imagesActives />

          {episode.tronque && (
            <p className="mx-auto mt-8 max-w-[34em] rounded-xl border border-bordure p-3 text-sm text-texte-doux">
              Cet épisode a atteint la longueur maximale et s&apos;arrête un peu brusquement.
            </p>
          )}

          {episode.statutContinuite !== "ok" && estLeDernier && (
            <div className="mx-auto mt-8 max-w-[34em]">
              <MessageErreur
                erreur={{
                  code: "continuite",
                  titre:
                    episode.statutContinuite === "en_attente"
                      ? "Continuité pas encore mise à jour"
                      : "La continuité n'a pas été mise à jour après cet épisode",
                  message: episode.erreurContinuite ?? "Le résumé et la continuité de cet épisode manquent encore.",
                }}
              >
                <button
                  type="button"
                  className="text-sm text-or underline underline-offset-4"
                  onClick={() => void reessayerContinuite(episode.id).then(() => router.refresh())}
                >
                  Mettre à jour maintenant
                </button>
              </MessageErreur>
            </div>
          )}
        </>
      )}

      {erreur && (
        <div className="mx-auto mt-6 max-w-[34em]">
          <MessageErreur erreur={erreur} />
        </div>
      )}

      {/* Navigation et actions */}
      <nav className="mx-auto mt-14 max-w-[34em] border-t border-bordure pt-8" aria-label="Actions sur l'épisode">
        <div className="ornement mx-auto mb-8 max-w-48 text-xs" aria-hidden>
          ✦
        </div>

        <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:justify-center">
          {suivant ? (
            <Link href={`/lecteur/${suivant.id}`} className={STYLES_BOUTON.principal}>
              Épisode suivant →
            </Link>
          ) : (
            <Link href="/?lancer=1" className={`${STYLES_BOUTON.principal} ${occupe ? "pointer-events-none opacity-40" : ""}`}>
              Épisode suivant
            </Link>
          )}
          <button
            type="button"
            className={STYLES_BOUTON.secondaire}
            onClick={regenerer}
            disabled={!estLeDernier || occupe || suppression}
            title={estLeDernier ? undefined : "Seul le dernier épisode peut être régénéré"}
          >
            Régénérer
          </button>
          <button
            type="button"
            className={STYLES_BOUTON.danger}
            onClick={supprimer}
            disabled={occupe || suppression}
          >
            {suppression ? "Suppression…" : "Supprimer"}
          </button>
        </div>
        {!estLeDernier && (
          <p className="mt-3 text-center text-xs text-texte-pale">Seul le dernier épisode peut être régénéré.</p>
        )}

        <div className="mt-8 flex justify-between gap-4 text-sm">
          {precedent ? (
            <Link href={`/lecteur/${precedent.id}`} className="max-w-[48%] text-texte-doux hover:text-or">
              ← Épisode {precedent.numero}
              <span className="block truncate italic">« {precedent.titre} »</span>
            </Link>
          ) : (
            <span />
          )}
          <Link href="/bibliotheque" className="text-texte-doux hover:text-or">
            Bibliothèque
          </Link>
        </div>
      </nav>
    </div>
  );
}
