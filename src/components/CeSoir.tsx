"use client";

/**
 * Page d'accueil « Ce soir » : le gros bouton, le panneau d'options et le lecteur en streaming.
 */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { OptionsEpisode } from "@/lib/types";
import { BarreLecture, MessageErreur, STYLES_BOUTON } from "./Interface";
import { PanneauOptions } from "./PanneauOptions";
import { useGeneration } from "./useGeneration";
import { VueGeneration } from "./VueGeneration";

const CLE_PREFERENCES = "soirs-mayfair:preferences";

interface Props {
  cleManquante: boolean;
  prochainNumero: number;
  dernier: { id: string; numero: number; titre: string } | null;
  generationServeur: boolean;
  lancerAuto: boolean;
}

export function CeSoir({ cleManquante, prochainNumero, dernier, generationServeur, lancerAuto }: Props) {
  const router = useRouter();
  const [options, setOptions] = useState<OptionsEpisode>({});
  const [panneauOuvert, setPanneauOuvert] = useState(false);
  const { etat, lancer, reessayerContinuite } = useGeneration({ onFin: () => router.refresh() });
  const haut = useRef<HTMLDivElement>(null);
  const dejaLance = useRef(false);

  // Longueur et « qualité max » sont mémorisées d'un soir à l'autre.
  useEffect(() => {
    try {
      const prefs = JSON.parse(localStorage.getItem(CLE_PREFERENCES) || "{}");
      setOptions((o) => ({ ...o, longueur: prefs.longueur, qualiteMax: prefs.qualiteMax }));
    } catch {
      /* rien */
    }
  }, []);
  useEffect(() => {
    localStorage.setItem(
      CLE_PREFERENCES,
      JSON.stringify({ longueur: options.longueur, qualiteMax: options.qualiteMax }),
    );
  }, [options.longueur, options.qualiteMax]);

  const raconter = (opts: OptionsEpisode = options) => {
    setPanneauOuvert(false);
    void lancer({ options: opts });
    // L'idée libre ne vaut que pour cet épisode.
    setOptions((o) => ({ ...o, idee: undefined }));
    requestAnimationFrame(() => haut.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };

  // « Épisode suivant » depuis le lecteur arrive ici avec ?lancer=1
  useEffect(() => {
    if (!lancerAuto || dejaLance.current) return;
    dejaLance.current = true;
    router.replace("/", { scroll: false });
    let prefs: OptionsEpisode = {};
    try {
      prefs = JSON.parse(localStorage.getItem(CLE_PREFERENCES) || "{}");
    } catch {
      /* rien */
    }
    raconter({ longueur: prefs.longueur, qualiteMax: prefs.qualiteMax });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lancerAuto]);

  const actif = etat.phase !== "inactif";
  const occupe = etat.phase === "connexion" || etat.phase === "ecriture" || etat.phase === "continuite";

  return (
    <div ref={haut} className="scroll-mt-4">
      {actif && <BarreLecture />}

      {!actif && (
        <section className="apparition pb-4 pt-6 text-center sm:pt-10">
          <p className="petites-caps font-titre text-[0.95rem] text-or">
            Ce soir · {new Date().toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" })}
          </p>
          <h1 className="mt-3 font-titre text-[2.6rem] font-medium italic leading-[1.05] text-texte sm:text-5xl">
            {prochainNumero === 1 ? "Le premier épisode t'attend" : `L'épisode ${prochainNumero} t'attend`}
          </h1>
          {dernier ? (
            <p className="mx-auto mt-4 max-w-md text-texte-doux">
              Dernièrement :{" "}
              <Link href={`/lecteur/${dernier.id}`} className="italic text-texte underline decoration-or/50 underline-offset-4">
                « {dernier.titre} »
              </Link>
            </p>
          ) : (
            <p className="mx-auto mt-4 max-w-md text-texte-doux">
              Mi-décembre à Londres. Delio, son club Nulle Part, les dîners du off et The Usual Suspects.
            </p>
          )}

          <div className="ornement mx-auto my-8 max-w-60 text-xs" aria-hidden>
            ✦
          </div>

          {cleManquante && (
            <div className="mx-auto mb-6 max-w-md text-left">
              <MessageErreur
                erreur={{
                  code: "cle_manquante",
                  titre: "Clé API manquante",
                  message:
                    "Crée un fichier .env.local à la racine du projet avec la ligne ANTHROPIC_API_KEY=sk-ant-… (voir le README), puis relance npm run dev.",
                }}
              />
            </div>
          )}

          {generationServeur && (
            <p className="mx-auto mb-6 max-w-md rounded-xl border border-bordure p-3 text-sm text-texte-doux">
              Un épisode est encore en train de s&apos;écrire sur l&apos;ordinateur. Il apparaîtra dans la{" "}
              <Link href="/bibliotheque" className="text-or underline underline-offset-4">
                bibliothèque
              </Link>{" "}
              dès qu&apos;il sera prêt.
            </p>
          )}

          <button
            type="button"
            onClick={() => raconter()}
            className="group relative w-full max-w-sm overflow-hidden rounded-full bg-or px-8 py-5 font-titre text-[1.55rem] font-semibold italic text-fond shadow-[0_18px_40px_-18px_var(--or)] transition-all hover:bg-or-pale active:scale-[0.98]"
          >
            Raconte-moi la suite
          </button>

          <div className="mx-auto mt-6 max-w-xl text-left">
            <button
              type="button"
              onClick={() => setPanneauOuvert((o) => !o)}
              aria-expanded={panneauOuvert}
              className="petites-caps mx-auto flex items-center gap-2 font-titre text-[1rem] text-texte-doux transition-colors hover:text-or"
            >
              Options de la soirée
              <span className={`transition-transform ${panneauOuvert ? "rotate-180" : ""}`} aria-hidden>
                ▾
              </span>
            </button>
            {panneauOuvert && (
              <div className="apparition">
                <PanneauOptions options={options} onChange={setOptions} />
                <button type="button" onClick={() => raconter()} className={`${STYLES_BOUTON.principal} mt-6 w-full py-3.5`}>
                  Raconte-moi la suite
                </button>
              </div>
            )}
          </div>
        </section>
      )}

      {actif && (
        <VueGeneration
          etat={etat}
          onReessayerContinuite={etat.episodeId ? () => reessayerContinuite(etat.episodeId!) : undefined}
          actions={
            <>
              <button type="button" className={STYLES_BOUTON.principal} disabled={occupe} onClick={() => raconter()}>
                {etat.phase === "erreur" && !etat.episodeId ? "Réessayer" : "Épisode suivant"}
              </button>
              {etat.episodeId && (
                <button
                  type="button"
                  className={STYLES_BOUTON.secondaire}
                  disabled={occupe}
                  onClick={() => {
                    if (confirm("Réécrire cet épisode ? La version actuelle sera remplacée.")) {
                      void lancer({ regenerer: etat.episodeId! });
                      haut.current?.scrollIntoView({ behavior: "smooth" });
                    }
                  }}
                >
                  Régénérer
                </button>
              )}
              <Link href="/bibliotheque" className={STYLES_BOUTON.secondaire}>
                Bibliothèque
              </Link>
            </>
          }
        />
      )}
    </div>
  );
}
