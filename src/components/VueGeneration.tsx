"use client";

/**
 * Affichage d'un épisode en train de s'écrire : petit bandeau d'état, récit en streaming,
 * erreurs éventuelles et état de la mise à jour de la continuité.
 */
import Link from "next/link";
import { useEffect, useState } from "react";
import { tempsDeLecture } from "@/lib/recit";
import { MessageErreur, nomModele } from "./Interface";
import { Recit } from "./Recit";
import type { EtatGeneration } from "./useGeneration";

const PHRASES_ATTENTE = [
  "Inès vérifie l'agenda de Delio…",
  "Delio change de tenue (encore)…",
  "Charlotte a déjà tout réservé…",
  "Mathilde rallume sa cire à Grasse…",
  "Zoé repère un lieu pour la soirée…",
  "Mrs Abbott relit la liste d'attente…",
  "Saskia repère un volcan pour la prochaine Nuit…",
  "Bertrand obtient une table que personne n'obtient…",
  "Noah envoie un message dans le groupe…",
  "On allume les bougies à Mayfair…",
];

function PhraseAttente() {
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((x) => (x + 1) % PHRASES_ATTENTE.length), 2600);
    return () => clearInterval(t);
  }, []);
  return (
    <p key={i} className="apparition text-center font-titre text-xl italic text-texte-doux">
      {PHRASES_ATTENTE[i]}
    </p>
  );
}

function Point({ actif }: { actif: boolean }) {
  return (
    <span className={`inline-block h-2 w-2 rounded-full ${actif ? "animate-pulse bg-rouge-vif" : "bg-or"}`} aria-hidden />
  );
}

export function VueGeneration({
  etat,
  actions,
  onReessayerContinuite,
}: {
  etat: EtatGeneration;
  actions?: React.ReactNode;
  onReessayerContinuite?: () => void;
}) {
  const { phase, texte, decors, numero, modele, continuite, erreur, tronque, episodeId } = etat;
  const ecrit = texte.trim().length > 0;

  return (
    <div>
      {/* Bandeau d'état */}
      <div className="petites-caps mb-6 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-center font-titre text-[0.9rem] text-texte-doux">
        {(phase === "connexion" || phase === "ecriture") && (
          <>
            <Point actif />
            <span>{numero ? `Épisode ${numero}` : "Nouvel épisode"} · s&apos;écrit sous tes yeux</span>
            {modele && <span className="text-texte-pale">· {nomModele(modele)}</span>}
          </>
        )}
        {phase === "continuite" && (
          <>
            <Point actif />
            <span>Épisode enregistré · mise à jour de la continuité…</span>
          </>
        )}
        {phase === "termine" && (
          <>
            <Point actif={false} />
            <span>
              Épisode enregistré · {tempsDeLecture(texte)} min de lecture
              {continuite?.statut === "ok" && " · continuité à jour"}
            </span>
          </>
        )}
      </div>

      {phase !== "erreur" && !ecrit && <PhraseAttente />}

      {ecrit && (
        <Recit
          texte={texte}
          decors={decors}
          imagesActives={etat.imagesActives ?? false}
          enCours={phase === "connexion" || phase === "ecriture"}
        />
      )}

      <div className="mx-auto mt-10 max-w-[34em] space-y-4">
        {tronque && (
          <p className="rounded-xl border border-bordure p-3 text-sm text-texte-doux">
            L&apos;épisode a atteint la longueur maximale et s&apos;arrête un peu brusquement. Tu peux le régénérer en
            choisissant une longueur plus courte.
          </p>
        )}

        {continuite?.statut === "erreur" && (
          <MessageErreur
            erreur={{
              code: "continuite",
              titre: "L'épisode est enregistré, mais la continuité n'a pas pu être mise à jour",
              message: continuite.message ?? "Erreur inconnue.",
            }}
          >
            {onReessayerContinuite && (
              <button type="button" onClick={onReessayerContinuite} className="text-sm text-or underline underline-offset-4">
                Réessayer la mise à jour
              </button>
            )}
            <Link href="/continuite" className="text-sm text-or underline underline-offset-4">
              Corriger à la main
            </Link>
          </MessageErreur>
        )}

        {erreur && (
          <MessageErreur erreur={erreur}>
            {episodeId && (
              <Link href={`/lecteur/${episodeId}`} className="text-sm text-or underline underline-offset-4">
                Ouvrir l&apos;épisode enregistré
              </Link>
            )}
            {(erreur.code === "coupure" || erreur.code === "deja_en_cours") && (
              <Link href="/bibliotheque" className="text-sm text-or underline underline-offset-4">
                Aller à la bibliothèque
              </Link>
            )}
          </MessageErreur>
        )}

        {actions && (phase === "termine" || phase === "erreur") && (
          <div className="apparition flex flex-wrap justify-center gap-3 pt-2">{actions}</div>
        )}
      </div>
    </div>
  );
}
