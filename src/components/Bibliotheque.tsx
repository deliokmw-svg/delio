"use client";

/**
 * Liste des épisodes avec recherche et filtres (personnage, type de soirée).
 */
import Link from "next/link";
import { useMemo, useState } from "react";
import { CONFIG, TYPES_SOIREE } from "@/config";
import type { ResumeEpisode } from "@/lib/types";
import { formaterDate, LienBouton } from "./Interface";

/** Recherche insensible aux accents et à la casse. */
const normaliser = (s: string) =>
  s
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();

export function Bibliotheque({ episodes }: { episodes: ResumeEpisode[] }) {
  const [recherche, setRecherche] = useState("");
  const [personnage, setPersonnage] = useState("");
  const [type, setType] = useState("");

  // Seuls les personnages et types réellement présents sont proposés dans les filtres.
  const personnagesPresents = useMemo(
    () => [...new Set(episodes.flatMap((e) => [...e.personnages, ...(e.options.personnages ?? [])]))].sort(),
    [episodes],
  );
  const typesPresents = useMemo(
    () => TYPES_SOIREE.filter((t) => episodes.some((e) => e.options.type === t)),
    [episodes],
  );

  const filtres = useMemo(() => {
    const q = normaliser(recherche.trim());
    return episodes.filter((e) => {
      if (personnage && !e.personnages.includes(personnage) && !e.options.personnages?.includes(personnage)) return false;
      if (type && e.options.type !== type) return false;
      if (!q) return true;
      const botte = normaliser(
        [e.titre, e.resume ?? "", e.options.idee ?? "", e.options.lieu ?? "", e.personnages.join(" "), `episode ${e.numero}`].join(" "),
      );
      return q.split(/\s+/).every((mot) => botte.includes(mot));
    });
  }, [episodes, recherche, personnage, type]);

  if (episodes.length === 0) {
    return (
      <div className="apparition py-16 text-center">
        <p className="font-titre text-3xl italic text-texte">La bibliothèque est encore vide.</p>
        <p className="mt-3 text-texte-doux">Le premier épisode n&apos;attend que toi.</p>
        <div className="mt-8">
          <LienBouton href="/" variante="principal">
            Raconte-moi la suite
          </LienBouton>
        </div>
      </div>
    );
  }

  return (
    <div className="apparition">
      <header className="mb-6 text-center">
        <h1 className="font-titre text-4xl font-medium italic">Bibliothèque</h1>
        <p className="petites-caps mt-1 font-titre text-texte-pale">
          {episodes.length} épisode{episodes.length > 1 ? "s" : ""}
        </p>
      </header>

      <div className="mb-8 grid gap-3 sm:grid-cols-[1fr_auto_auto]">
        <input
          type="search"
          className="champ"
          placeholder="Rechercher un titre, un lieu, une idée…"
          value={recherche}
          onChange={(e) => setRecherche(e.target.value)}
          aria-label="Rechercher"
        />
        <select className="champ sm:w-44" value={personnage} onChange={(e) => setPersonnage(e.target.value)} aria-label="Filtrer par personnage">
          <option value="">Tous les personnages</option>
          {personnagesPresents.map((p) => (
            <option key={p}>{p}</option>
          ))}
        </select>
        <select className="champ sm:w-44" value={type} onChange={(e) => setType(e.target.value)} aria-label="Filtrer par type de soirée">
          <option value="">Tous les types</option>
          {typesPresents.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
      </div>

      {filtres.length === 0 && <p className="py-10 text-center italic text-texte-doux">Aucun épisode ne correspond.</p>}

      <ol className="space-y-4">
        {filtres.map((e) => (
          <li key={e.id}>
            <Link
              href={`/lecteur/${e.id}`}
              className="group block rounded-2xl border border-bordure bg-fond-2/60 p-5 transition-colors hover:border-or/60"
            >
              <div className="petites-caps flex flex-wrap items-baseline justify-between gap-x-3 font-titre text-[0.85rem] text-texte-pale">
                <span className="text-or">Épisode {e.numero}</span>
                <span>
                  {formaterDate(e.dateCreation)} · {Math.max(1, Math.round(e.mots / CONFIG.motsParMinute))} min
                </span>
              </div>
              <h2 className="mt-1 font-titre text-[1.6rem] font-medium italic leading-tight text-texte transition-colors group-hover:text-or-pale">
                « {e.titre} »
              </h2>
              {e.resume ? (
                <p className="mt-2 line-clamp-2 text-[0.95rem] leading-relaxed text-texte-doux">{e.resume}</p>
              ) : (
                <p className="mt-2 text-[0.9rem] italic text-texte-pale">Résumé pas encore disponible.</p>
              )}
              <div className="mt-3 flex flex-wrap gap-1.5 text-[0.75rem]">
                {e.options.type && (
                  <span className="rounded-full border border-or/50 px-2.5 py-0.5 text-or">{e.options.type}</span>
                )}
                {e.personnages.map((p) => (
                  <span key={p} className="rounded-full border border-bordure px-2.5 py-0.5 text-texte-doux">
                    {p}
                  </span>
                ))}
              </div>
            </Link>
          </li>
        ))}
      </ol>
    </div>
  );
}
