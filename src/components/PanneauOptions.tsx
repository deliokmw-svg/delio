"use client";

/**
 * Panneau d'options repliable de l'accueil : type de soirée, personnages, lieu, humeur,
 * longueur, idée libre et « qualité max ».
 */
import { DRAMAS, HUMEURS, LIEUX, LONGUEURS, PERSONNAGES_OPTIONS, TYPES_SOIREE, type Longueur } from "@/config";
import type { OptionsEpisode } from "@/lib/types";

function Puce({
  actif,
  onClick,
  children,
  role = "radio",
}: {
  actif: boolean;
  onClick: () => void;
  children: React.ReactNode;
  role?: "radio" | "checkbox";
}) {
  return (
    <button
      type="button"
      role={role}
      aria-checked={actif}
      onClick={onClick}
      className="rounded-full border border-bordure px-3.5 py-1.5 text-[0.9rem] text-texte-doux transition-colors hover:border-or/70 hover:text-texte aria-checked:border-or aria-checked:bg-or/15 aria-checked:text-or-pale"
    >
      {children}
    </button>
  );
}

function Rubrique({ titre, children }: { titre: string; children: React.ReactNode }) {
  return (
    <fieldset className="mb-6">
      <legend className="petites-caps mb-2.5 font-titre text-[0.95rem] text-or">{titre}</legend>
      {children}
    </fieldset>
  );
}

export function PanneauOptions({
  options,
  onChange,
}: {
  options: OptionsEpisode;
  onChange: (options: OptionsEpisode) => void;
}) {
  const maj = (changement: Partial<OptionsEpisode>) => onChange({ ...options, ...changement });
  const basculer = <T,>(valeur: T | undefined, choix: T) => (valeur === choix ? undefined : choix);
  const lieuEstPredefini = LIEUX.includes((options.lieu ?? "") as (typeof LIEUX)[number]);

  return (
    <div className="pt-5">
      <Rubrique titre="Type de soirée">
        <div className="flex flex-wrap gap-2" role="radiogroup">
          {TYPES_SOIREE.map((t) => (
            <Puce key={t} actif={options.type === t} onClick={() => maj({ type: basculer(options.type, t) })}>
              {t}
            </Puce>
          ))}
        </div>
      </Rubrique>

      <Rubrique titre="Personnages à mettre en avant">
        <div className="flex flex-wrap gap-2">
          {PERSONNAGES_OPTIONS.map((p) => {
            const actif = options.personnages?.includes(p) ?? false;
            return (
              <Puce
                key={p}
                role="checkbox"
                actif={actif}
                onClick={() =>
                  maj({
                    personnages: actif
                      ? (options.personnages ?? []).filter((x) => x !== p)
                      : [...(options.personnages ?? []), p],
                  })
                }
              >
                {p}
              </Puce>
            );
          })}
        </div>
      </Rubrique>

      <Rubrique titre="Lieu">
        <div className="mb-3 flex flex-wrap gap-2" role="radiogroup">
          {LIEUX.map((l) => (
            <Puce key={l} actif={options.lieu === l} onClick={() => maj({ lieu: basculer(options.lieu, l) })}>
              {l}
            </Puce>
          ))}
        </div>
        <input
          type="text"
          className="champ"
          placeholder="Ou un autre lieu : Marrakech, Venise, le Léman…"
          value={lieuEstPredefini ? "" : (options.lieu ?? "")}
          onChange={(e) => maj({ lieu: e.target.value || undefined })}
          maxLength={120}
        />
      </Rubrique>

      <Rubrique titre="Humeur">
        <div className="flex flex-wrap gap-2" role="radiogroup">
          {HUMEURS.map((h) => (
            <Puce key={h} actif={options.humeur === h} onClick={() => maj({ humeur: basculer(options.humeur, h) })}>
              {h}
            </Puce>
          ))}
        </div>
      </Rubrique>

      <Rubrique titre="Drama">
        <div className="flex flex-wrap gap-2" role="radiogroup">
          <Puce actif={!options.drama} onClick={() => maj({ drama: undefined })}>
            au hasard (dosé)
          </Puce>
          {(Object.keys(DRAMAS) as (keyof typeof DRAMAS)[]).map((cle) => (
            <Puce key={cle} actif={options.drama === cle} onClick={() => maj({ drama: cle })}>
              {DRAMAS[cle].split(" :")[0].toLowerCase()}
            </Puce>
          ))}
        </div>
      </Rubrique>

      <Rubrique titre="Longueur">
        <div className="flex flex-wrap gap-2" role="radiogroup">
          {(Object.keys(LONGUEURS) as Longueur[]).map((cle) => (
            <Puce key={cle} actif={(options.longueur ?? "normale") === cle} onClick={() => maj({ longueur: cle })}>
              {LONGUEURS[cle].label} · ~{LONGUEURS[cle].mots.toLocaleString("fr-FR")} mots
            </Puce>
          ))}
        </div>
      </Rubrique>

      <Rubrique titre="Mon idée">
        <textarea
          className="champ min-h-24 resize-y leading-relaxed"
          placeholder="Ex. : Delio organise un dîner où Isabelle n'était pas invitée…"
          value={options.idee ?? ""}
          onChange={(e) => maj({ idee: e.target.value || undefined })}
          maxLength={2000}
        />
      </Rubrique>

      <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-bordure p-3.5">
        <input
          type="checkbox"
          className="mt-1 h-4 w-4 accent-[var(--or)]"
          checked={options.qualiteMax ?? false}
          onChange={(e) => maj({ qualiteMax: e.target.checked || undefined })}
        />
        <span>
          <span className="block text-texte">Qualité max</span>
          <span className="block text-sm text-texte-doux">Écrit avec Claude Opus : plus fin, un peu plus lent et plus cher.</span>
        </span>
      </label>
    </div>
  );
}
