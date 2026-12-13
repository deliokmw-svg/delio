"use client";

/**
 * Page d'admin de la continuité : lecture, édition à la main, réinitialisation.
 */
import { useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import type { ErreurLisible } from "@/lib/types";
import { MessageErreur, STYLES_BOUTON } from "./Interface";

export function EditeurContinuite({ contenuInitial }: { contenuInitial: string }) {
  const [enregistre, setEnregistre] = useState(contenuInitial);
  const [brouillon, setBrouillon] = useState(contenuInitial);
  const [mode, setMode] = useState<"lecture" | "edition">("lecture");
  const [occupe, setOccupe] = useState(false);
  const [erreur, setErreur] = useState<ErreurLisible | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const modifie = brouillon !== enregistre;

  const appeler = async (methode: "PUT" | "POST", corps: unknown, succes: string) => {
    setOccupe(true);
    setErreur(null);
    setInfo(null);
    try {
      const reponse = await fetch("/api/continuite", {
        method: methode,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(corps),
      });
      const donnees = (await reponse.json().catch(() => null)) as { contenu?: string; titre?: string; message?: string } | null;
      if (!reponse.ok || donnees?.contenu === undefined) {
        setErreur({
          code: "continuite",
          titre: donnees?.titre ?? "Enregistrement impossible",
          message: donnees?.message ?? `Erreur ${reponse.status}`,
        });
        return;
      }
      setEnregistre(donnees.contenu);
      setBrouillon(donnees.contenu);
      setMode("lecture");
      setInfo(succes);
    } catch {
      setErreur({ code: "reseau", titre: "Impossible de joindre le site", message: "Vérifie que npm run dev tourne toujours." });
    } finally {
      setOccupe(false);
    }
  };

  return (
    <div className="apparition">
      <header className="mb-6 text-center">
        <h1 className="font-titre text-4xl font-medium italic">Continuité</h1>
        <p className="mx-auto mt-2 max-w-md text-[0.95rem] text-texte-doux">
          L&apos;aide-mémoire de l&apos;histoire. Il est mis à jour automatiquement après chaque épisode, et tu peux le
          corriger à la main.
        </p>
      </header>

      <div className="mb-5 flex flex-wrap justify-center gap-2">
        <button
          type="button"
          className={mode === "lecture" ? STYLES_BOUTON.principal : STYLES_BOUTON.secondaire}
          onClick={() => setMode("lecture")}
        >
          Lire
        </button>
        <button
          type="button"
          className={mode === "edition" ? STYLES_BOUTON.principal : STYLES_BOUTON.secondaire}
          onClick={() => setMode("edition")}
        >
          Modifier
        </button>
      </div>

      {erreur && (
        <div className="mb-4">
          <MessageErreur erreur={erreur} />
        </div>
      )}
      {info && <p className="apparition mb-4 text-center text-sm text-or">{info}</p>}

      {mode === "lecture" ? (
        <div className="recit rounded-2xl border border-bordure bg-fond-2/60 p-5 [&_h1]:mb-4 [&_h1]:font-titre [&_h1]:text-2xl [&_h1]:italic [&_h2]:mt-6 [&_h2]:text-left [&_h2]:text-xl [&_h3]:mt-5 [&_h3]:font-titre [&_h3]:text-lg [&_h3]:text-or">
          <ReactMarkdown remarkPlugins={[remarkGfm]}>{enregistre}</ReactMarkdown>
        </div>
      ) : (
        <div>
          <textarea
            className="champ min-h-[60vh] font-mono text-[0.9rem] leading-relaxed"
            value={brouillon}
            onChange={(e) => setBrouillon(e.target.value)}
            spellCheck={false}
            aria-label="Continuité (Markdown)"
          />
          <div className="mt-4 flex flex-wrap gap-3">
            <button
              type="button"
              className={STYLES_BOUTON.principal}
              disabled={!modifie || occupe}
              onClick={() => appeler("PUT", { contenu: brouillon }, "Continuité enregistrée.")}
            >
              {occupe ? "Enregistrement…" : "Enregistrer"}
            </button>
            <button type="button" className={STYLES_BOUTON.secondaire} disabled={!modifie || occupe} onClick={() => setBrouillon(enregistre)}>
              Annuler les modifications
            </button>
          </div>
        </div>
      )}

      <div className="mt-12 border-t border-bordure pt-6 text-center">
        <button
          type="button"
          className={STYLES_BOUTON.danger}
          disabled={occupe}
          onClick={() => {
            if (
              confirm(
                "Réinitialiser la continuité ? Elle reviendra au point de départ de la bible (mi-décembre). Les épisodes de la bibliothèque sont conservés.",
              )
            ) {
              void appeler("POST", { action: "reinitialiser" }, "Continuité réinitialisée au point de départ de la bible.");
            }
          }}
        >
          Réinitialiser la continuité
        </button>
      </div>
    </div>
  );
}
